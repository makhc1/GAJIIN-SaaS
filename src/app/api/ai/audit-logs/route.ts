import { ApiError, errorResponse, handleApiError } from "@/lib/server/http";
import { getSupabaseAdmin } from "@/lib/server/supabase";
import { getWorkspaceId } from "@/lib/server/env";

export const dynamic = "force-dynamic";

interface AuditJoinRow {
  id: string;
  proposal_id: string;
  action: "APPROVE" | "EDIT_APPROVE" | "REJECT";
  actor_name: string;
  before_payload: Record<string, unknown> | null;
  after_payload: Record<string, unknown> | null;
  notes: string | null;
  created_at: string;
  ai_proposals:
    | { workspace_id: string; raw_prompt: string; status: string }
    | { workspace_id: string; raw_prompt: string; status: string }[]
    | null;
}

/**
 * GET /api/ai/audit-logs?limit=30
 * Riwayat otorisasi manusia (HITL) untuk workspace aktif.
 */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const limitParam = url.searchParams.get("limit");
    const limit = limitParam === null ? 30 : Number(limitParam);

    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new ApiError("Parameter limit harus bilangan bulat 1 sampai 100.", 400);
    }

    const { data, error } = await getSupabaseAdmin()
      .from("ai_audit_logs")
      .select(
        "id, proposal_id, action, actor_name, before_payload, after_payload, notes, created_at, ai_proposals!inner(workspace_id, raw_prompt, status)",
      )
      .eq("ai_proposals.workspace_id", getWorkspaceId())
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) {
      console.error("[GET /api/ai/audit-logs] db error:", error);
      return errorResponse("Gagal mengambil audit log HITL.", 500);
    }

    const rows = ((data ?? []) as unknown as AuditJoinRow[]).map((row) => {
      const prop = Array.isArray(row.ai_proposals) ? row.ai_proposals[0] : row.ai_proposals;
      return {
        id: row.id,
        proposal_id: row.proposal_id,
        action: row.action,
        actor_name: row.actor_name,
        raw_prompt: prop?.raw_prompt ?? "",
        final_status: prop?.status ?? "",
        before_payload: row.before_payload,
        after_payload: row.after_payload,
        notes: row.notes,
        created_at: row.created_at,
      };
    });

    return Response.json({ data: rows });
  } catch (error) {
    return handleApiError(error);
  }
}
