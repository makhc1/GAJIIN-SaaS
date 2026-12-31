import { ApiError, errorResponse, handleApiError } from "@/lib/server/http";
import { getSupabaseAdmin } from "@/lib/server/supabase";
import { getWorkspaceId } from "@/lib/server/env";

export const dynamic = "force-dynamic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * DELETE /api/payroll/adjustments/[id]
 * Menghapus penyesuaian bonus/potongan/kasbon. Jika kind='kasbon', cicilan terkait
 * di kasbon_entries ikut terhapus otomatis (ON DELETE CASCADE).
 */
export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    if (!UUID_RE.test(id)) {
      throw new ApiError("ID penyesuaian tidak valid (harus UUID).", 400);
    }

    const { data, error } = await getSupabaseAdmin()
      .from("payroll_adjustments")
      .delete()
      .eq("workspace_id", getWorkspaceId())
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("[DELETE /api/payroll/adjustments/[id]] delete error:", error);
      return errorResponse("Gagal menghapus penyesuaian payroll.", 500);
    }
    if (!data) throw new ApiError("Penyesuaian tidak ditemukan.", 404);

    return Response.json({ deleted: true, id: data.id });
  } catch (error) {
    return handleApiError(error);
  }
}
