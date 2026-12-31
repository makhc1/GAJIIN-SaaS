import { ApiError, handleApiError, mapDbError, readJsonBody } from "@/lib/server/http";
import { getSupabaseAdmin } from "@/lib/server/supabase";
import { getWorkspaceId } from "@/lib/server/env";
import { isValidIsoDate } from "@/lib/server/date";

export const dynamic = "force-dynamic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DECISIONS = ["APPROVE", "EDIT_APPROVE", "REJECT"] as const;
type Decision = (typeof DECISIONS)[number];

interface RevisedItem {
  worker_id: string;
  qty: number;
  rate?: number;
  job_name?: string;
  work_date?: string;
}

function validateRevisedItems(value: unknown): RevisedItem[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new ApiError("revised_items wajib berupa array yang berisi minimal satu item untuk EDIT_APPROVE.", 400);
  }
  return value.map((raw, index) => {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      throw new ApiError(`revised_items[${index}] harus berupa objek.`, 400);
    }
    const item = raw as Record<string, unknown>;
    const workerId = typeof item.worker_id === "string" ? item.worker_id.trim() : "";
    if (!UUID_RE.test(workerId)) {
      throw new ApiError(`revised_items[${index}].worker_id tidak valid (harus UUID).`, 400);
    }
    const qty = item.qty;
    if (typeof qty !== "number" || !Number.isInteger(qty) || qty <= 0) {
      throw new ApiError(`revised_items[${index}].qty harus bilangan bulat lebih dari 0.`, 400);
    }
    const out: RevisedItem = { worker_id: workerId, qty };
    if (item.rate !== undefined && item.rate !== null) {
      if (typeof item.rate !== "number" || !Number.isFinite(item.rate) || item.rate < 0) {
        throw new ApiError(`revised_items[${index}].rate harus angka minimal 0.`, 400);
      }
      out.rate = item.rate;
    }
    if (item.job_name !== undefined && item.job_name !== null) {
      if (typeof item.job_name !== "string" || item.job_name.trim() === "") {
        throw new ApiError(`revised_items[${index}].job_name tidak valid.`, 400);
      }
      out.job_name = item.job_name.trim();
    }
    if (item.work_date !== undefined && item.work_date !== null) {
      if (typeof item.work_date !== "string" || !isValidIsoDate(item.work_date)) {
        throw new ApiError(`revised_items[${index}].work_date tidak valid. Gunakan YYYY-MM-DD.`, 400);
      }
      out.work_date = item.work_date;
    }
    return out;
  });
}

/**
 * POST /api/ai/proposals/[id]/decide
 * Body: { decision, actor_name, revised_items?, notes? }
 * Semua efek (insert job_submissions, update proposal, audit log) dijalankan
 * atomik di dalam RPC PostgreSQL decide_ai_proposal.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    if (!UUID_RE.test(id)) {
      throw new ApiError("ID proposal tidak valid (harus UUID).", 400);
    }

    const body = await readJsonBody(request);

    const decision = typeof body.decision === "string" ? body.decision.trim().toUpperCase() : "";
    if (!DECISIONS.includes(decision as Decision)) {
      throw new ApiError("decision harus salah satu dari APPROVE, EDIT_APPROVE, atau REJECT.", 400);
    }

    const actorName = typeof body.actor_name === "string" ? body.actor_name.trim() : "";
    if (!actorName) throw new ApiError("actor_name wajib diisi.", 400);
    if (actorName.length > 200) throw new ApiError("actor_name maksimal 200 karakter.", 400);

    let notes: string | null = null;
    if (body.notes !== undefined && body.notes !== null) {
      if (typeof body.notes !== "string") throw new ApiError("notes harus berupa teks.", 400);
      if (body.notes.length > 2000) throw new ApiError("notes maksimal 2000 karakter.", 400);
      notes = body.notes.trim() || null;
    }

    let revisedItems: RevisedItem[] | null = null;
    if (decision === "EDIT_APPROVE") {
      revisedItems = validateRevisedItems(body.revised_items);
    }

    const { data, error } = await getSupabaseAdmin().rpc("decide_ai_proposal", {
      p_proposal_id: id,
      p_workspace_id: getWorkspaceId(),
      p_decision: decision,
      p_actor_name: actorName,
      p_revised_items: revisedItems,
      p_notes: notes,
    });

    if (error) throw mapDbError(error, "Gagal memproses keputusan proposal.");

    return Response.json(data, { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
