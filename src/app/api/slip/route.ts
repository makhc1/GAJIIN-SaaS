import { ApiError, errorResponse, handleApiError } from "@/lib/server/http";
import { fetchAllRows, getSupabaseAdmin } from "@/lib/server/supabase";
import { getWorkspaceId } from "@/lib/server/env";
import { formatPeriodLabel, isValidIsoDate, startOfMonth, todayJakarta } from "@/lib/server/date";

export const dynamic = "force-dynamic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface SubmissionRow {
  job_name: string;
  accepted_qty: number;
  unit: string;
  applied_rate: number | string;
  total_wage: number | string;
}

interface AdjustmentRow {
  id: string;
  kind: "bonus" | "potongan" | "kasbon";
  amount: number | string;
  notes: string | null;
  period_start: string;
  period_end: string;
}

interface KasbonRow {
  entry_type: "pinjaman" | "cicilan";
  amount: number | string;
}

/**
 * GET /api/slip?worker_id=uuid&start_date=YYYY-MM-DD&end_date=YYYY-MM-DD
 * Rincian slip upah seorang pekerja beserta bonus, potongan, cicilan kasbon & sisa kasbon.
 */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const workerId = url.searchParams.get("worker_id");
    const startParam = url.searchParams.get("start_date");
    const endParam = url.searchParams.get("end_date");

    if (!workerId || !UUID_RE.test(workerId)) {
      throw new ApiError("Parameter worker_id wajib diisi dengan UUID yang valid.", 400);
    }
    if (startParam !== null && !isValidIsoDate(startParam)) {
      throw new ApiError("Format start_date tidak valid. Gunakan YYYY-MM-DD.", 400);
    }
    if (endParam !== null && !isValidIsoDate(endParam)) {
      throw new ApiError("Format end_date tidak valid. Gunakan YYYY-MM-DD.", 400);
    }

    const today = todayJakarta();
    const startDate = startParam ?? startOfMonth(today);
    const endDate = endParam ?? today;
    if (startDate > endDate) {
      throw new ApiError("start_date tidak boleh lebih besar dari end_date.", 400);
    }

    const supabase = getSupabaseAdmin();
    const workspaceId = getWorkspaceId();

    const [workerRes, subsRes, adjRes, kasbonRes] = await Promise.all([
      supabase
        .from("workers")
        .select("id, name, sector")
        .eq("workspace_id", workspaceId)
        .eq("id", workerId)
        .maybeSingle(),
      fetchAllRows<SubmissionRow>((from, to) =>
        supabase
          .from("job_submissions")
          .select("id, job_name, accepted_qty, unit, applied_rate, total_wage")
          .eq("workspace_id", workspaceId)
          .eq("worker_id", workerId)
          .gte("work_date", startDate)
          .lte("work_date", endDate)
          .gt("accepted_qty", 0)
          .order("work_date", { ascending: true })
          .order("id", { ascending: true })
          .range(from, to),
      ),
      supabase
        .from("payroll_adjustments")
        .select("id, kind, amount, notes, period_start, period_end")
        .eq("workspace_id", workspaceId)
        .eq("worker_id", workerId)
        .lte("period_start", endDate)
        .gte("period_end", startDate)
        .order("period_start", { ascending: true }),
      supabase
        .from("kasbon_entries")
        .select("entry_type, amount")
        .eq("workspace_id", workspaceId)
        .eq("worker_id", workerId),
    ]);

    if (workerRes.error || subsRes.error || adjRes.error || kasbonRes.error) {
      console.error(
        "[GET /api/slip] db error:",
        workerRes.error ?? subsRes.error ?? adjRes.error ?? kasbonRes.error,
      );
      return errorResponse("Gagal mengambil data slip gaji.", 500);
    }
    if (!workerRes.data) throw new ApiError("Pekerja tidak ditemukan.", 404);

    const grouped = new Map<string, { label: string; qty: number; unit: string; rate: number; subtotal: number }>();
    for (const row of subsRes.data) {
      const rate = Number(row.applied_rate);
      const key = `${row.job_name}__${rate}__${row.unit}`;
      const entry = grouped.get(key) ?? {
        label: row.job_name,
        qty: 0,
        unit: row.unit,
        rate,
        subtotal: 0,
      };
      entry.qty += Number(row.accepted_qty) || 0;
      entry.subtotal += Number(row.total_wage) || 0;
      grouped.set(key, entry);
    }

    const rows = Array.from(grouped.values()).sort((a, b) => b.subtotal - a.subtotal);
    const totalJobWage = rows.reduce((acc, r) => acc + r.subtotal, 0);

    const adjustments = ((adjRes.data ?? []) as AdjustmentRow[]).map((a) => ({
      id: a.id,
      kind: a.kind,
      amount: Number(a.amount) || 0,
      notes: a.notes,
      period_start: a.period_start,
      period_end: a.period_end,
    }));

    const totalBonus = adjustments.filter((a) => a.kind === "bonus").reduce((acc, a) => acc + a.amount, 0);
    const totalPotongan = adjustments.filter((a) => a.kind === "potongan").reduce((acc, a) => acc + a.amount, 0);
    const totalKasbon = adjustments.filter((a) => a.kind === "kasbon").reduce((acc, a) => acc + a.amount, 0);

    const sisaKasbon = Math.max(
      0,
      ((kasbonRes.data ?? []) as KasbonRow[]).reduce(
        (acc, r) => acc + (r.entry_type === "pinjaman" ? Number(r.amount) : -Number(r.amount)),
        0,
      ),
    );

    const total = totalJobWage + totalBonus - totalPotongan - totalKasbon;
    const worker = workerRes.data;

    return Response.json({
      worker: { id: worker.id, name: worker.name, sector: worker.sector },
      period_label: formatPeriodLabel(startDate, endDate),
      number: `Slip Upah #UPH-${startDate.replace(/-/g, "")}-${String(worker.id).slice(0, 3).toUpperCase()}`,
      start_date: startDate,
      end_date: endDate,
      rows,
      adjustments,
      total_job_wage: totalJobWage,
      total_bonus: totalBonus,
      total_potongan: totalPotongan,
      total_kasbon: totalKasbon,
      sisa_kasbon: sisaKasbon,
      total,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
