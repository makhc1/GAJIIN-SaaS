import { ApiError, errorResponse, handleApiError } from "@/lib/server/http";
import { getSupabaseAdmin } from "@/lib/server/supabase";
import { getWorkspaceId } from "@/lib/server/env";

export const dynamic = "force-dynamic";

const ALLOWED_STATUSES = ["PENDING_APPROVAL", "APPROVED", "EDITED_AND_APPROVED", "REJECTED"];

/**
 * GET /api/ai/proposals?status=PENDING_APPROVAL
 * Daftar proposal AI (default semua status, terbaru dulu).
 */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const limitParam = url.searchParams.get("limit");
    const limit = limitParam === null ? 20 : Number(limitParam);

    if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
      throw new ApiError("Parameter limit harus bilangan bulat 1 sampai 50.", 400);
    }
    if (status !== null && !ALLOWED_STATUSES.includes(status)) {
      throw new ApiError(`Parameter status tidak valid. Pilihan: ${ALLOWED_STATUSES.join(", ")}.`, 400);
    }

    let query = getSupabaseAdmin()
      .from("ai_proposals")
      .select("id, raw_prompt, reasoning_trace, proposed_items, anomaly_warning, status, decided_at, created_at")
      .eq("workspace_id", getWorkspaceId())
      .order("created_at", { ascending: false })
      .limit(limit);

    if (status) query = query.eq("status", status);

    const { data, error } = await query;
    if (error) {
      console.error("[GET /api/ai/proposals] db error:", error);
      return errorResponse("Gagal mengambil daftar proposal AI.", 500);
    }

    return Response.json({ data: data ?? [] });
  } catch (error) {
    return handleApiError(error);
  }
}
