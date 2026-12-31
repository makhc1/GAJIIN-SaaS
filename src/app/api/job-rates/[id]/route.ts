import { ApiError, errorResponse, handleApiError, readJsonBody } from "@/lib/server/http";
import { getSupabaseAdmin } from "@/lib/server/supabase";
import { getWorkspaceId } from "@/lib/server/env";
import { isValidIsoDate, todayJakarta } from "@/lib/server/date";

export const dynamic = "force-dynamic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALLOWED_SECTORS = ["Konveksi", "Agensi konten", "Kurir lokal"];

/**
 * PATCH /api/job-rates/[id]
 * Body: { job_name?, sector?, unit?, default_rate?, effective_date?, is_active? }
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    if (!UUID_RE.test(id)) {
      throw new ApiError("ID tarif tidak valid (harus UUID).", 400);
    }

    const body = await readJsonBody(request);
    const updates: Record<string, unknown> = {};

    if (body.job_name !== undefined) {
      const jobName = typeof body.job_name === "string" ? body.job_name.trim() : "";
      if (!jobName) throw new ApiError("Nama job tidak boleh kosong.", 400);
      updates.job_name = jobName;
    }

    if (body.sector !== undefined) {
      const sector = typeof body.sector === "string" ? body.sector.trim() : "";
      if (!ALLOWED_SECTORS.includes(sector)) {
        throw new ApiError(`Sector tidak valid. Pilihan: ${ALLOWED_SECTORS.join(", ")}.`, 400);
      }
      updates.sector = sector;
    }

    if (body.unit !== undefined) {
      const unit = typeof body.unit === "string" ? body.unit.trim() : "";
      if (!unit) throw new ApiError("Satuan tidak boleh kosong.", 400);
      updates.unit = unit;
    }

    if (body.default_rate !== undefined) {
      if (
        typeof body.default_rate !== "number" ||
        !Number.isFinite(body.default_rate) ||
        body.default_rate <= 0
      ) {
        throw new ApiError("default_rate harus angka lebih dari 0.", 400);
      }
      updates.default_rate = body.default_rate;
    }

    if (body.effective_date !== undefined) {
      if (typeof body.effective_date !== "string" || !isValidIsoDate(body.effective_date)) {
        throw new ApiError("effective_date tidak valid. Gunakan YYYY-MM-DD.", 400);
      }
      updates.effective_date = body.effective_date;
    }

    if (body.is_active !== undefined) {
      if (typeof body.is_active !== "boolean") {
        throw new ApiError("is_active harus boolean.", 400);
      }
      updates.is_active = body.is_active;
    }

    if (Object.keys(updates).length === 0) {
      throw new ApiError("Tidak ada data yang diperbarui.", 400);
    }

    const { data, error } = await getSupabaseAdmin()
      .from("job_rates")
      .update(updates)
      .eq("workspace_id", getWorkspaceId())
      .eq("id", id)
      .select("id, job_name, sector, unit, default_rate, effective_date, is_active")
      .maybeSingle();

    if (error) {
      console.error("[PATCH /api/job-rates/[id]] update error:", error);
      return errorResponse("Gagal memperbarui tarif.", 500);
    }
    if (!data) throw new ApiError("Tarif tidak ditemukan.", 404);

    const today = todayJakarta();
    const status = !data.is_active
      ? "Nonaktif"
      : data.effective_date > today
        ? "Terjadwal"
        : "Aktif";

    return Response.json({
      data: {
        ...data,
        default_rate: Number(data.default_rate),
        status,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
