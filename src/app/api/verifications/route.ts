import { errorResponse, handleApiError } from "@/lib/server/http";
import { getSupabaseAdmin } from "@/lib/server/supabase";
import { getWorkspaceId } from "@/lib/server/env";
import { formatDateShort, isValidIsoDate } from "@/lib/server/date";

export const dynamic = "force-dynamic";

interface VerifRow {
  id: string;
  worker_id: string;
  job_name: string;
  sector: string;
  submitted_qty: number;
  accepted_qty: number;
  unit: string;
  applied_rate: number | string;
  total_wage: number | string;
  work_date: string;
  workers: { name: string } | { name: string }[] | null;
}

function workerName(row: VerifRow): string {
  const w = row.workers;
  if (!w) return "-";
  return Array.isArray(w) ? (w[0]?.name ?? "-") : (w.name ?? "-");
}

/**
 * GET /api/verifications
 * Antrean setoran berstatus "Dikirim" yang menunggu verifikasi QC.
 */
export async function GET() {
  try {
    const { data, error } = await getSupabaseAdmin()
      .from("job_submissions")
      .select(
        "id, worker_id, job_name, sector, submitted_qty, accepted_qty, unit, applied_rate, total_wage, work_date, workers(name)",
      )
      .eq("workspace_id", getWorkspaceId())
      .eq("status", "Dikirim")
      .order("work_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      console.error("[GET /api/verifications] db error:", error);
      return errorResponse("Gagal mengambil antrean verifikasi.", 500);
    }

    const rows = ((data ?? []) as unknown as VerifRow[]).map((row) => ({
      id: row.id,
      worker_id: row.worker_id,
      worker_name: workerName(row),
      job_name: row.job_name,
      sector: row.sector,
      submitted_qty: Number(row.submitted_qty),
      accepted_qty: Number(row.accepted_qty),
      unit: row.unit,
      applied_rate: Number(row.applied_rate),
      total_wage: Number(row.total_wage),
      work_date: row.work_date,
      date_label: isValidIsoDate(row.work_date) ? formatDateShort(row.work_date) : row.work_date,
    }));

    return Response.json({ data: rows });
  } catch (error) {
    return handleApiError(error);
  }
}
