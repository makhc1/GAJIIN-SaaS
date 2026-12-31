import { ApiError, errorResponse, handleApiError, readJsonBody } from "@/lib/server/http";
import { getSupabaseAdmin } from "@/lib/server/supabase";
import { getWorkspaceId } from "@/lib/server/env";

export const dynamic = "force-dynamic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALLOWED_SECTORS = ["Konveksi", "Agensi konten", "Kurir lokal"];
const ALLOWED_STATUSES = ["Aktif", "Cuti", "Nonaktif"];

/**
 * PATCH /api/workers/[id]
 * Body: { name?, phone?, sector?, daily_avg_output?, status? }
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    if (!UUID_RE.test(id)) {
      throw new ApiError("ID pekerja tidak valid (harus UUID).", 400);
    }

    const body = await readJsonBody(request);
    const updates: Record<string, unknown> = {};

    if (body.name !== undefined) {
      const name = typeof body.name === "string" ? body.name.trim() : "";
      if (!name) throw new ApiError("Nama pekerja tidak boleh kosong.", 400);
      if (name.length > 120) throw new ApiError("Nama pekerja maksimal 120 karakter.", 400);
      updates.name = name;
    }

    if (body.phone !== undefined) {
      if (body.phone === null) {
        updates.phone = null;
      } else if (typeof body.phone === "string") {
        updates.phone = body.phone.trim() || null;
      } else {
        throw new ApiError("phone harus berupa teks.", 400);
      }
    }

    if (body.sector !== undefined) {
      const sector = typeof body.sector === "string" ? body.sector.trim() : "";
      if (!ALLOWED_SECTORS.includes(sector)) {
        throw new ApiError(`Sector tidak valid. Pilihan: ${ALLOWED_SECTORS.join(", ")}.`, 400);
      }
      updates.sector = sector;
    }

    if (body.status !== undefined) {
      const status = typeof body.status === "string" ? body.status.trim() : "";
      if (!ALLOWED_STATUSES.includes(status)) {
        throw new ApiError(`Status tidak valid. Pilihan: ${ALLOWED_STATUSES.join(", ")}.`, 400);
      }
      updates.status = status;
    }

    if (body.daily_avg_output !== undefined) {
      if (
        typeof body.daily_avg_output !== "number" ||
        !Number.isFinite(body.daily_avg_output) ||
        body.daily_avg_output <= 0
      ) {
        throw new ApiError("daily_avg_output harus angka lebih dari 0.", 400);
      }
      updates.daily_avg_output = body.daily_avg_output;
    }

    if (Object.keys(updates).length === 0) {
      throw new ApiError("Tidak ada data yang diperbarui.", 400);
    }

    const { data, error } = await getSupabaseAdmin()
      .from("workers")
      .update(updates)
      .eq("workspace_id", getWorkspaceId())
      .eq("id", id)
      .select("id, name, sector, phone, daily_avg_output, status, created_at")
      .maybeSingle();

    if (error) {
      console.error("[PATCH /api/workers/[id]] update error:", error);
      return errorResponse("Gagal memperbarui data pekerja.", 500);
    }
    if (!data) throw new ApiError("Pekerja tidak ditemukan.", 404);

    return Response.json({ data });
  } catch (error) {
    return handleApiError(error);
  }
}
