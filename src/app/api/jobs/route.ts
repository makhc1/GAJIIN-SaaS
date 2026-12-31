import { ApiError, errorResponse, handleApiError, readJsonBody } from "@/lib/server/http";
import { getSupabaseAdmin } from "@/lib/server/supabase";
import { getWorkspaceId } from "@/lib/server/env";
import { formatDateShort, isValidIsoDate, todayJakarta } from "@/lib/server/date";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const dynamic = "force-dynamic";

const ALLOWED_LIMITS = [10, 15] as const;
const ALLOWED_STATUSES = [
  "Dikirim",
  "Diverifikasi",
  "Diverifikasi HITL",
  "Masuk payroll",
  "Dibayar",
  "Ditolak QC",
] as const;
const ALLOWED_STATUS_FILTERS = ["all", ...ALLOWED_STATUSES] as const;

interface JobRow {
  id: string;
  work_date: string;
  job_name: string;
  sector: string;
  submitted_qty: number;
  accepted_qty: number;
  unit: string;
  applied_rate: number | string;
  total_wage: number | string;
  status: string;
  workers: { name: string } | { name: string }[] | null;
}

function workerName(row: JobRow): string {
  const w = row.workers;
  if (!w) return "-";
  if (Array.isArray(w)) return w[0]?.name ?? "-";
  return w.name ?? "-";
}

/**
 * GET /api/jobs
 * Query: page (default 1), limit (10 | 15, default 10), status (all | ...)
 */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const pageParam = url.searchParams.get("page");
    const limitParam = url.searchParams.get("limit");
    const status = url.searchParams.get("status") ?? "all";

    const page = pageParam === null ? 1 : Number(pageParam);
    if (!Number.isInteger(page) || page < 1) {
      throw new ApiError("Parameter page harus bilangan bulat minimal 1.", 400);
    }

    const limit = limitParam === null ? 10 : Number(limitParam);
    if (!Number.isInteger(limit) || !ALLOWED_LIMITS.includes(limit as (typeof ALLOWED_LIMITS)[number])) {
      throw new ApiError("Parameter limit hanya boleh 10 atau 15.", 400);
    }

    if (!ALLOWED_STATUS_FILTERS.includes(status as (typeof ALLOWED_STATUS_FILTERS)[number])) {
      throw new ApiError(
        `Parameter status tidak valid. Pilihan yang tersedia: ${ALLOWED_STATUS_FILTERS.join(", ")}.`,
        400,
      );
    }

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = getSupabaseAdmin()
      .from("job_submissions")
      .select(
        "id, work_date, job_name, sector, submitted_qty, accepted_qty, unit, applied_rate, total_wage, status, workers(name)",
        { count: "exact" },
      )
      .eq("workspace_id", getWorkspaceId())
      .order("work_date", { ascending: false })
      .order("created_at", { ascending: false })
      .range(from, to);

    if (status !== "all") query = query.eq("status", status);

    const { data, count, error } = await query;
    if (error) {
      console.error("[GET /api/jobs] db error:", error);
      return errorResponse("Gagal mengambil data job.", 500);
    }

    const rows = (data ?? []) as unknown as JobRow[];
    const totalItems = count ?? 0;
    const totalPages = Math.ceil(totalItems / limit);

    return Response.json({
      data: rows.map((row) => ({
        id: row.id,
        work_date: row.work_date,
        date_label: isValidIsoDate(row.work_date) ? formatDateShort(row.work_date) : row.work_date,
        job_name: row.job_name,
        sector: row.sector,
        worker_name: workerName(row),
        submitted_qty: Number(row.submitted_qty),
        accepted_qty: Number(row.accepted_qty),
        unit: row.unit,
        applied_rate: Number(row.applied_rate),
        total_wage: Number(row.total_wage),
        status: row.status,
      })),
      pagination: {
        current_page: page,
        per_page: limit,
        total_items: totalItems,
        total_pages: totalPages,
        has_prev: page > 1,
        has_next: page < totalPages,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/jobs
 * Membuat setoran manual (status Dikirim, menunggu verifikasi QC).
 * Body: { worker_id, job_rate_id, submitted_qty, work_date? }
 */
export async function POST(request: Request) {
  try {
    const body = await readJsonBody(request);
    const workerId = typeof body.worker_id === "string" ? body.worker_id.trim() : "";
    const rateId = typeof body.job_rate_id === "string" ? body.job_rate_id.trim() : "";
    if (!UUID_RE.test(workerId)) throw new ApiError("worker_id tidak valid (harus UUID).", 400);
    if (!UUID_RE.test(rateId)) throw new ApiError("job_rate_id tidak valid (harus UUID).", 400);

    const qty = body.submitted_qty;
    if (typeof qty !== "number" || !Number.isInteger(qty) || qty <= 0) {
      throw new ApiError("submitted_qty harus bilangan bulat lebih dari 0.", 400);
    }

    let workDate = todayJakarta();
    if (body.work_date !== undefined && body.work_date !== null) {
      if (typeof body.work_date !== "string" || !isValidIsoDate(body.work_date)) {
        throw new ApiError("work_date tidak valid. Gunakan YYYY-MM-DD.", 400);
      }
      workDate = body.work_date;
    }

    const supabase = getSupabaseAdmin();
    const workspaceId = getWorkspaceId();

    const [workerRes, rateRes] = await Promise.all([
      supabase
        .from("workers")
        .select("id, name, status")
        .eq("workspace_id", workspaceId)
        .eq("id", workerId)
        .maybeSingle(),
      supabase
        .from("job_rates")
        .select("id, job_name, sector, unit, default_rate")
        .eq("workspace_id", workspaceId)
        .eq("id", rateId)
        .maybeSingle(),
    ]);

    if (workerRes.error || rateRes.error) {
      console.error("[POST /api/jobs] lookup error:", workerRes.error ?? rateRes.error);
      return errorResponse("Gagal memvalidasi pekerja atau tarif.", 500);
    }
    if (!workerRes.data) throw new ApiError("Pekerja tidak ditemukan.", 404);
    if (!rateRes.data) throw new ApiError("Jenis job/tarif tidak ditemukan.", 404);

    const worker = workerRes.data;
    const rate = rateRes.data;

    const { data, error } = await supabase
      .from("job_submissions")
      .insert({
        workspace_id: workspaceId,
        worker_id: worker.id,
        job_rate_id: rate.id,
        job_name: rate.job_name,
        sector: rate.sector,
        submitted_qty: qty,
        accepted_qty: 0,
        unit: rate.unit,
        applied_rate: rate.default_rate,
        status: "Dikirim",
        source: "MANUAL",
        work_date: workDate,
      })
      .select("id, work_date, job_name, sector, submitted_qty, accepted_qty, unit, applied_rate, total_wage, status")
      .single();

    if (error || !data) {
      console.error("[POST /api/jobs] insert error:", error);
      return errorResponse("Gagal membuat job baru.", 500);
    }

    return Response.json({ data }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
