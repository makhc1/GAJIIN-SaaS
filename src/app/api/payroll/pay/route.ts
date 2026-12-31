import { ApiError, errorResponse, handleApiError, readJsonBody } from "@/lib/server/http";
import { getSupabaseAdmin } from "@/lib/server/supabase";
import { getWorkspaceId } from "@/lib/server/env";
import { isValidIsoDate } from "@/lib/server/date";

export const dynamic = "force-dynamic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * POST /api/payroll/pay
 * Body: { start_date, end_date, worker_id? }
 * Menandai setoran terverifikasi pada rentang periode sebagai "Dibayar".
 */
export async function POST(request: Request) {
  try {
    const body = await readJsonBody(request);
    const startDate = typeof body.start_date === "string" ? body.start_date.trim() : "";
    const endDate = typeof body.end_date === "string" ? body.end_date.trim() : "";
    if (!isValidIsoDate(startDate) || !isValidIsoDate(endDate)) {
      throw new ApiError("start_date dan end_date wajib diisi dengan format YYYY-MM-DD.", 400);
    }
    if (startDate > endDate) {
      throw new ApiError("start_date tidak boleh lebih besar dari end_date.", 400);
    }

    let workerId: string | null = null;
    if (body.worker_id !== undefined && body.worker_id !== null && body.worker_id !== "") {
      if (typeof body.worker_id !== "string" || !UUID_RE.test(body.worker_id)) {
        throw new ApiError("worker_id tidak valid (harus UUID).", 400);
      }
      workerId = body.worker_id;
    }

    let query = getSupabaseAdmin()
      .from("job_submissions")
      .update({ status: "Dibayar" })
      .eq("workspace_id", getWorkspaceId())
      .in("status", ["Diverifikasi", "Diverifikasi HITL", "Masuk payroll"])
      .gte("work_date", startDate)
      .lte("work_date", endDate)
      .select("id");

    if (workerId) query = query.eq("worker_id", workerId);

    const { data, error } = await query;
    if (error) {
      console.error("[POST /api/payroll/pay] update error:", error);
      return errorResponse("Gagal memproses pembayaran payroll.", 500);
    }

    const updated = data?.length ?? 0;
    if (updated === 0) {
      throw new ApiError("Tidak ada setoran terverifikasi yang bisa dibayar pada periode ini.", 422);
    }

    return Response.json({ updated, message: `${updated} setoran ditandai sudah dibayar.` });
  } catch (error) {
    return handleApiError(error);
  }
}
