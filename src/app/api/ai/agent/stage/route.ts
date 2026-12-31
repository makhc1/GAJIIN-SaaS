import { ApiError, handleApiError, readJsonBody } from "@/lib/server/http";
import { getSupabaseAdmin } from "@/lib/server/supabase";
import { getWorkspaceId } from "@/lib/server/env";
import { isValidIsoDate, todayJakarta } from "@/lib/server/date";
import {
  extractSubmissionItems,
  formatNumberId,
  formatRupiah,
  resolveJobRate,
  resolveWorker,
  type JobRateRef,
  type WorkerRef,
} from "@/lib/server/ai";

export const dynamic = "force-dynamic";

interface ProposedItem {
  worker_id: string;
  worker_name: string;
  job_name: string;
  job_rate_id: string;
  sector: string;
  qty: number;
  unit: string;
  rate: number;
  subtotal: number;
  work_date?: string;
}

interface TraceStep {
  tool: string;
  status: "done" | "warn";
  detail: string;
}

/**
 * POST /api/ai/agent/stage
 * Body: { prompt: string }
 * Menyimpan proposal AI ke ai_proposals (PENDING_APPROVAL) tanpa menyentuh job_submissions.
 */
export async function POST(request: Request) {
  try {
    const body = await readJsonBody(request);
    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    if (!prompt) throw new ApiError("Prompt wajib diisi.", 400);
    if (prompt.length > 2000) {
      throw new ApiError("Prompt terlalu panjang. Maksimal 2000 karakter.", 400);
    }

    const supabase = getSupabaseAdmin();
    const workspaceId = getWorkspaceId();
    const today = todayJakarta();

    const [workersRes, ratesRes] = await Promise.all([
      supabase
        .from("workers")
        .select("id, name, sector, daily_avg_output, status")
        .eq("workspace_id", workspaceId)
        .eq("status", "Aktif")
        .order("name", { ascending: true }),
      supabase
        .from("job_rates")
        .select("id, job_name, sector, unit, default_rate")
        .eq("workspace_id", workspaceId)
        .eq("is_active", true)
        .lte("effective_date", today)
        .order("job_name", { ascending: true }),
    ]);

    if (workersRes.error || ratesRes.error) {
      console.error("[POST /api/ai/agent/stage] master data error:", workersRes.error ?? ratesRes.error);
      return Response.json({ error: "Gagal mengambil data master pekerja atau tarif." }, { status: 500 });
    }

    const workers: WorkerRef[] = (workersRes.data ?? []).map((w) => ({
      id: w.id,
      name: w.name,
      sector: w.sector,
      daily_avg_output: Number(w.daily_avg_output ?? 0),
      status: w.status,
    }));
    const jobRates: JobRateRef[] = (ratesRes.data ?? []).map((r) => ({
      id: r.id,
      job_name: r.job_name,
      sector: r.sector,
      unit: r.unit,
      default_rate: Number(r.default_rate),
    }));

    if (workers.length === 0) {
      throw new ApiError("Belum ada data pekerja aktif untuk workspace ini.", 422);
    }
    if (jobRates.length === 0) {
      throw new ApiError("Belum ada data tarif job aktif untuk workspace ini.", 422);
    }

    let extracted: Awaited<ReturnType<typeof extractSubmissionItems>>;
    try {
      extracted = await extractSubmissionItems(prompt, workers, jobRates);
    } catch (error) {
      console.error("[POST /api/ai/agent/stage] AI error:", error);
      throw new ApiError("Gagal memproses perintah dengan AI. Silakan coba lagi.", 502);
    }

    if (!extracted || extracted.length === 0) {
      throw new ApiError("Tidak ada setoran yang bisa diekstrak dari perintah tersebut.", 422);
    }

    const proposedItems: ProposedItem[] = [];
    const resolveErrors: string[] = [];

    for (const item of extracted) {
      const workerResult = resolveWorker(item.worker_name, workers);
      if (!workerResult.matched) {
        if (workerResult.ambiguous.length > 0) {
          resolveErrors.push(
            `Nama pekerja "${item.worker_name}" ambigu (kandidat: ${workerResult.ambiguous
              .map((w) => w.name)
              .join(", ")}). Tulis nama yang lebih spesifik.`,
          );
        } else {
          resolveErrors.push(
            `Pekerja "${item.worker_name}" tidak ditemukan atau tidak aktif. Pekerja tersedia: ${workers
              .map((w) => w.name)
              .join(", ")}.`,
          );
        }
        continue;
      }
      const worker = workerResult.matched;

      const rate = resolveJobRate(item.job_name, jobRates, worker.sector);
      if (!rate) {
        resolveErrors.push(
          `Jenis job "${item.job_name}" tidak ditemukan pada daftar tarif aktif. Tarif tersedia: ${jobRates
            .map((r) => r.job_name)
            .join(", ")}.`,
        );
        continue;
      }

      const proposed: ProposedItem = {
        worker_id: worker.id,
        worker_name: worker.name,
        job_name: rate.job_name,
        job_rate_id: rate.id,
        sector: rate.sector,
        qty: item.qty,
        unit: rate.unit,
        rate: rate.default_rate,
        subtotal: item.qty * rate.default_rate,
      };
      if (item.work_date && isValidIsoDate(item.work_date)) {
        proposed.work_date = item.work_date;
      }
      proposedItems.push(proposed);
    }

    if (resolveErrors.length > 0) {
      throw new ApiError("Sebagian data setoran tidak dapat diproses.", 422, resolveErrors);
    }

    // Deteksi anomali: qty > daily_avg_output * 2.5
    const warningParts: string[] = [];
    const anomalyDetails: string[] = [];

    for (const item of proposedItems) {
      const worker = workers.find((w) => w.id === item.worker_id);
      const avg = worker?.daily_avg_output ?? 0;
      if (avg > 0 && item.qty > avg * 2.5) {
        const spikePct = Math.floor(((item.qty - avg) / avg) * 100);
        warningParts.push(
          `Terdeteksi lonjakan jumlah (${formatNumberId(item.qty)} ${item.unit} vs rata-rata ${formatNumberId(
            avg,
          )} ${item.unit}). Wajib tinjau manusia sebelum masuk payroll.`,
        );
        anomalyDetails.push(
          `Lonjakan +${spikePct}% dari rata-rata harian (${formatNumberId(avg)} ${item.unit})`,
        );
      }
    }

    const anomalyWarning = warningParts.length > 0 ? warningParts.join(" ") : null;

    const reasoningTrace: TraceStep[] = [
      {
        tool: "ekstrak_entitas()",
        status: "done",
        detail: proposedItems
          .map((i) => `${i.worker_name} · ${formatNumberId(i.qty)} ${i.unit}`)
          .join("; "),
      },
      {
        tool: "cek_tarif_pekerja()",
        status: "done",
        detail: proposedItems
          .map((i) => `Tarif aktif: ${formatRupiah(i.rate)}/${i.unit}`)
          .join("; "),
      },
      {
        tool: "deteksi_anomali()",
        status: anomalyWarning ? "warn" : "done",
        detail:
          anomalyDetails.length > 0
            ? anomalyDetails.join("; ")
            : "Tidak ada anomali pada setoran ini.",
      },
    ];

    const { data: inserted, error: insertError } = await supabase
      .from("ai_proposals")
      .insert({
        workspace_id: workspaceId,
        raw_prompt: prompt,
        reasoning_trace: reasoningTrace,
        proposed_items: proposedItems,
        anomaly_warning: anomalyWarning,
        status: "PENDING_APPROVAL",
      })
      .select("id, status")
      .single();

    if (insertError || !inserted) {
      console.error("[POST /api/ai/agent/stage] insert error:", insertError);
      return Response.json({ error: "Gagal menyimpan proposal AI." }, { status: 500 });
    }

    return Response.json(
      {
        proposal_id: inserted.id,
        status: inserted.status,
        reasoning_trace: reasoningTrace,
        anomaly_warning: anomalyWarning,
        proposed_items: proposedItems,
      },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
