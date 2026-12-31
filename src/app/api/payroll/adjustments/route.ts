import { ApiError, errorResponse, handleApiError, mapDbError, readJsonBody } from "@/lib/server/http";
import { getSupabaseAdmin } from "@/lib/server/supabase";
import { getWorkspaceId } from "@/lib/server/env";
import { isValidIsoDate } from "@/lib/server/date";

export const dynamic = "force-dynamic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALLOWED_KINDS = ["bonus", "potongan", "kasbon"] as const;

/**
 * GET /api/payroll/adjustments?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD&worker_id=uuid
 */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const startDate = url.searchParams.get("start_date");
    const endDate = url.searchParams.get("end_date");
    const workerId = url.searchParams.get("worker_id");

    if (startDate !== null && !isValidIsoDate(startDate)) {
      throw new ApiError("Format start_date tidak valid. Gunakan YYYY-MM-DD.", 400);
    }
    if (endDate !== null && !isValidIsoDate(endDate)) {
      throw new ApiError("Format end_date tidak valid. Gunakan YYYY-MM-DD.", 400);
    }
    if (workerId !== null && !UUID_RE.test(workerId)) {
      throw new ApiError("worker_id tidak valid (harus UUID).", 400);
    }

    let query = getSupabaseAdmin()
      .from("payroll_adjustments")
      .select("id, worker_id, period_start, period_end, kind, amount, notes, created_at, workers(name)")
      .eq("workspace_id", getWorkspaceId())
      .order("created_at", { ascending: false });

    if (workerId) query = query.eq("worker_id", workerId);
    if (startDate && endDate) {
      query = query.lte("period_start", endDate).gte("period_end", startDate);
    } else if (startDate) {
      query = query.gte("period_end", startDate);
    } else if (endDate) {
      query = query.lte("period_start", endDate);
    }

    const { data, error } = await query;
    if (error) {
      console.error("[GET /api/payroll/adjustments] db error:", error);
      return errorResponse("Gagal mengambil data penyesuaian payroll.", 500);
    }

    const rows = (data ?? []).map((row) => {
      const w = row.workers as { name?: string } | { name?: string }[] | null;
      const workerName = Array.isArray(w) ? (w[0]?.name ?? "-") : (w?.name ?? "-");
      return {
        id: row.id,
        worker_id: row.worker_id,
        worker_name: workerName,
        period_start: row.period_start,
        period_end: row.period_end,
        kind: row.kind,
        amount: Number(row.amount),
        notes: row.notes,
        created_at: row.created_at,
      };
    });

    return Response.json({ data: rows });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/payroll/adjustments
 * Body: { worker_id, period_start, period_end, kind: bonus | potongan | kasbon, amount, notes? }
 */
export async function POST(request: Request) {
  try {
    const body = await readJsonBody(request);
    const workerId = typeof body.worker_id === "string" ? body.worker_id.trim() : "";
    const periodStart = typeof body.period_start === "string" ? body.period_start.trim() : "";
    const periodEnd = typeof body.period_end === "string" ? body.period_end.trim() : "";
    const kind = typeof body.kind === "string" ? body.kind.trim().toLowerCase() : "";
    const amount = body.amount;

    if (!UUID_RE.test(workerId)) throw new ApiError("worker_id tidak valid (harus UUID).", 400);
    if (!isValidIsoDate(periodStart) || !isValidIsoDate(periodEnd)) {
      throw new ApiError("period_start dan period_end wajib format YYYY-MM-DD.", 400);
    }
    if (periodEnd < periodStart) {
      throw new ApiError("period_end tidak boleh lebih kecil dari period_start.", 400);
    }
    if (!ALLOWED_KINDS.includes(kind as (typeof ALLOWED_KINDS)[number])) {
      throw new ApiError("kind harus bonus, potongan, atau kasbon.", 400);
    }
    if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
      throw new ApiError("amount harus angka lebih dari 0.", 400);
    }

    let notes: string | null = null;
    if (body.notes !== undefined && body.notes !== null) {
      if (typeof body.notes !== "string") throw new ApiError("notes harus berupa teks.", 400);
      if (body.notes.length > 500) throw new ApiError("notes maksimal 500 karakter.", 400);
      notes = body.notes.trim() || null;
    }

    const { data, error } = await getSupabaseAdmin().rpc("add_payroll_adjustment", {
      p_workspace_id: getWorkspaceId(),
      p_worker_id: workerId,
      p_period_start: periodStart,
      p_period_end: periodEnd,
      p_kind: kind,
      p_amount: Math.round(amount),
      p_notes: notes,
    });

    if (error) throw mapDbError(error, "Gagal menyimpan penyesuaian payroll.");

    return Response.json({ data }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
