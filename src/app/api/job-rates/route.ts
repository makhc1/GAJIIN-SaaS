import { ApiError, errorResponse, handleApiError, readJsonBody } from "@/lib/server/http";
import { getSupabaseAdmin } from "@/lib/server/supabase";
import { getWorkspaceId } from "@/lib/server/env";
import { isValidIsoDate, todayJakarta } from "@/lib/server/date";

export const dynamic = "force-dynamic";

const ALLOWED_SECTORS = ["Konveksi", "Agensi konten", "Kurir lokal"];

/**
 * GET /api/job-rates
 * Master jenis job & tarif beserta status (Aktif | Terjadwal | Nonaktif).
 */
export async function GET() {
  try {
    const { data, error } = await getSupabaseAdmin()
      .from("job_rates")
      .select("id, job_name, sector, unit, default_rate, effective_date, is_active")
      .eq("workspace_id", getWorkspaceId())
      .order("sector", { ascending: true })
      .order("job_name", { ascending: true });

    if (error) {
      console.error("[GET /api/job-rates] db error:", error);
      return errorResponse("Gagal mengambil data tarif.", 500);
    }

    const today = todayJakarta();
    const rows = (data ?? []).map((r) => {
      const status = !r.is_active
        ? "Nonaktif"
        : r.effective_date > today
          ? "Terjadwal"
          : "Aktif";
      return {
        id: r.id,
        job_name: r.job_name,
        sector: r.sector,
        unit: r.unit,
        default_rate: Number(r.default_rate),
        effective_date: r.effective_date,
        is_active: r.is_active,
        status,
      };
    });

    return Response.json({ data: rows });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/job-rates
 * Body: { job_name, sector, unit, default_rate, effective_date? }
 */
export async function POST(request: Request) {
  try {
    const body = await readJsonBody(request);

    const jobName = typeof body.job_name === "string" ? body.job_name.trim() : "";
    if (!jobName) throw new ApiError("Nama job wajib diisi.", 400);

    const sector = typeof body.sector === "string" ? body.sector.trim() : "";
    if (!ALLOWED_SECTORS.includes(sector)) {
      throw new ApiError(`Sector tidak valid. Pilihan: ${ALLOWED_SECTORS.join(", ")}.`, 400);
    }

    const unit = typeof body.unit === "string" ? body.unit.trim() : "";
    if (!unit) throw new ApiError("Satuan wajib diisi.", 400);

    if (typeof body.default_rate !== "number" || !Number.isFinite(body.default_rate) || body.default_rate <= 0) {
      throw new ApiError("default_rate harus angka lebih dari 0.", 400);
    }

    let effectiveDate = todayJakarta();
    if (body.effective_date !== undefined && body.effective_date !== null) {
      if (typeof body.effective_date !== "string" || !isValidIsoDate(body.effective_date)) {
        throw new ApiError("effective_date tidak valid. Gunakan YYYY-MM-DD.", 400);
      }
      effectiveDate = body.effective_date;
    }

    const { data, error } = await getSupabaseAdmin()
      .from("job_rates")
      .insert({
        workspace_id: getWorkspaceId(),
        job_name: jobName,
        sector,
        unit,
        default_rate: body.default_rate,
        effective_date: effectiveDate,
        is_active: true,
      })
      .select("id, job_name, sector, unit, default_rate, effective_date, is_active")
      .single();

    if (error || !data) {
      console.error("[POST /api/job-rates] insert error:", error);
      return errorResponse("Gagal menambah tarif.", 500);
    }

    return Response.json({ data }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

