import { ApiError, errorResponse, handleApiError, readJsonBody } from "@/lib/server/http";
import { fetchAllRows, getSupabaseAdmin } from "@/lib/server/supabase";
import { getWorkspaceId } from "@/lib/server/env";
import { formatDateShort, isValidIsoDate } from "@/lib/server/date";

export const dynamic = "force-dynamic";

const ALLOWED_SECTORS = ["Konveksi", "Agensi konten", "Kurir lokal"];
const ALLOWED_STATUSES = ["Aktif", "Cuti", "Nonaktif"];

interface SubmissionRow {
  id: string;
  worker_id: string;
  job_name: string;
  accepted_qty: number;
  submitted_qty: number;
  unit: string;
  applied_rate: number | string;
  total_wage: number | string;
  status: string;
  work_date: string;
  created_at: string;
}

/**
 * GET /api/workers
 * Daftar pekerja + total upah/output + riwayat job terbaru.
 */
export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const workspaceId = getWorkspaceId();

    const [workersRes, subsRes, kasbonRes] = await Promise.all([
      supabase
        .from("workers")
        .select("id, name, sector, phone, daily_avg_output, status, created_at")
        .eq("workspace_id", workspaceId)
        .order("name", { ascending: true }),
      fetchAllRows<SubmissionRow>((from, to) =>
        supabase
          .from("job_submissions")
          .select("id, worker_id, job_name, accepted_qty, submitted_qty, unit, applied_rate, total_wage, status, work_date, created_at")
          .eq("workspace_id", workspaceId)
          .order("work_date", { ascending: false })
          .order("created_at", { ascending: false })
          .order("id", { ascending: true })
          .range(from, to),
      ),
      fetchAllRows<{ worker_id: string; entry_type: string; amount: number | string }>((from, to) =>
        supabase
          .from("kasbon_entries")
          .select("id, worker_id, entry_type, amount")
          .eq("workspace_id", workspaceId)
          .order("id", { ascending: true })
          .range(from, to),
      ),
    ]);

    if (workersRes.error || subsRes.error || kasbonRes.error) {
      console.error("[GET /api/workers] db error:", workersRes.error ?? subsRes.error ?? kasbonRes.error);
      return errorResponse("Gagal mengambil data pekerja.", 500);
    }

    const kasbonByWorker = new Map<string, number>();
    for (const k of kasbonRes.data) {
      const cur = kasbonByWorker.get(k.worker_id) ?? 0;
      const amt = Number(k.amount) || 0;
      kasbonByWorker.set(k.worker_id, cur + (k.entry_type === "pinjaman" ? amt : -amt));
    }

    const subsByWorker = new Map<string, SubmissionRow[]>();
    for (const row of subsRes.data) {
      const list = subsByWorker.get(row.worker_id);
      if (list) list.push(row);
      else subsByWorker.set(row.worker_id, [row]);
    }

    const data = (workersRes.data ?? []).map((w) => {
      const rows = subsByWorker.get(w.id) ?? [];
      const totalOutput = rows.reduce((acc, r) => acc + (Number(r.accepted_qty) || 0), 0);
      const totalWage = rows.reduce((acc, r) => acc + (Number(r.total_wage) || 0), 0);
      return {
        id: w.id,
        name: w.name,
        sector: w.sector,
        phone: w.phone,
        daily_avg_output: Number(w.daily_avg_output ?? 0),
        status: w.status,
        total_output: totalOutput,
        total_wage: totalWage,
        sisa_kasbon: Math.max(0, kasbonByWorker.get(w.id) ?? 0),
        recent_history: rows.slice(0, 5).map((r) => ({
          id: r.id,
          job_name: r.job_name,
          work_date: r.work_date,
          date_label: isValidIsoDate(r.work_date) ? formatDateShort(r.work_date) : r.work_date,
          accepted_qty: Number(r.accepted_qty),
          submitted_qty: Number(r.submitted_qty),
          unit: r.unit,
          applied_rate: Number(r.applied_rate),
          total_wage: Number(r.total_wage),
          status: r.status,
        })),
      };
    });

    return Response.json({ data });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/workers
 * Body: { name, phone?, sector?, daily_avg_output?, status? }
 */
export async function POST(request: Request) {
  try {
    const body = await readJsonBody(request);
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name) throw new ApiError("Nama pekerja wajib diisi.", 400);
    if (name.length > 120) throw new ApiError("Nama pekerja maksimal 120 karakter.", 400);

    const sector = typeof body.sector === "string" && body.sector.trim() ? body.sector.trim() : "Konveksi";
    if (!ALLOWED_SECTORS.includes(sector)) {
      throw new ApiError(`Sector tidak valid. Pilihan: ${ALLOWED_SECTORS.join(", ")}.`, 400);
    }

    const status = typeof body.status === "string" && body.status.trim() ? body.status.trim() : "Aktif";
    if (!ALLOWED_STATUSES.includes(status)) {
      throw new ApiError(`Status tidak valid. Pilihan: ${ALLOWED_STATUSES.join(", ")}.`, 400);
    }

    let phone: string | null = null;
    if (body.phone !== undefined && body.phone !== null) {
      if (typeof body.phone !== "string") throw new ApiError("phone harus berupa teks.", 400);
      phone = body.phone.trim() || null;
    }

    let dailyAvg = 100;
    if (body.daily_avg_output !== undefined && body.daily_avg_output !== null) {
      if (typeof body.daily_avg_output !== "number" || !Number.isFinite(body.daily_avg_output) || body.daily_avg_output <= 0) {
        throw new ApiError("daily_avg_output harus angka lebih dari 0.", 400);
      }
      dailyAvg = body.daily_avg_output;
    }

    const { data, error } = await getSupabaseAdmin()
      .from("workers")
      .insert({
        workspace_id: getWorkspaceId(),
        name,
        sector,
        phone,
        daily_avg_output: dailyAvg,
        status,
      })
      .select("id, name, sector, phone, daily_avg_output, status, created_at")
      .single();

    if (error || !data) {
      console.error("[POST /api/workers] insert error:", error);
      return errorResponse("Gagal menambah pekerja.", 500);
    }

    return Response.json({ data }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
