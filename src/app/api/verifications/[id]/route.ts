import { ApiError, errorResponse, handleApiError, readJsonBody } from "@/lib/server/http";
import { getSupabaseAdmin } from "@/lib/server/supabase";
import { getWorkspaceId } from "@/lib/server/env";

export const dynamic = "force-dynamic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DECISIONS = ["ACCEPT_ALL", "ACCEPT_PARTIAL", "REJECT"] as const;

/**
 * PATCH /api/verifications/[id]
 * Body: { decision: ACCEPT_ALL | ACCEPT_PARTIAL | REJECT, accepted_qty? }
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    if (!UUID_RE.test(id)) throw new ApiError("ID setoran tidak valid (harus UUID).", 400);

    const body = await readJsonBody(request);
    const decision = typeof body.decision === "string" ? body.decision.trim().toUpperCase() : "";
    if (!DECISIONS.includes(decision as (typeof DECISIONS)[number])) {
      throw new ApiError("decision harus ACCEPT_ALL, ACCEPT_PARTIAL, atau REJECT.", 400);
    }

    const supabase = getSupabaseAdmin();
    const workspaceId = getWorkspaceId();

    const { data: current, error: findError } = await supabase
      .from("job_submissions")
      .select("id, submitted_qty, status")
      .eq("workspace_id", workspaceId)
      .eq("id", id)
      .maybeSingle();

    if (findError) {
      console.error("[PATCH /api/verifications] find error:", findError);
      return errorResponse("Gagal mengambil data setoran.", 500);
    }
    if (!current) throw new ApiError("Setoran tidak ditemukan.", 404);
    if (current.status !== "Dikirim") {
      throw new ApiError(`Setoran sudah diverifikasi sebelumnya (status: ${current.status}).`, 409);
    }

    const submitted = Number(current.submitted_qty);
    let acceptedQty: number;
    let newStatus: string;

    if (decision === "ACCEPT_ALL") {
      acceptedQty = submitted;
      newStatus = "Diverifikasi";
    } else if (decision === "REJECT") {
      acceptedQty = 0;
      newStatus = "Ditolak QC";
    } else {
      const val = body.accepted_qty;
      if (typeof val !== "number" || !Number.isInteger(val) || val < 0 || val > submitted) {
        throw new ApiError(`accepted_qty harus bilangan bulat 0 sampai ${submitted}.`, 400);
      }
      acceptedQty = val;
      newStatus = val === 0 ? "Ditolak QC" : "Diverifikasi";
    }

    const { data: updated, error: updateError } = await supabase
      .from("job_submissions")
      .update({ accepted_qty: acceptedQty, status: newStatus })
      .eq("workspace_id", workspaceId)
      .eq("id", id)
      .eq("status", "Dikirim")
      .select("id, submitted_qty, accepted_qty, unit, applied_rate, total_wage, status")
      .maybeSingle();

    if (updateError) {
      console.error("[PATCH /api/verifications] update error:", updateError);
      return errorResponse("Gagal menyimpan hasil verifikasi.", 500);
    }
    if (!updated) throw new ApiError("Setoran sudah diverifikasi sebelumnya.", 409);

    const message =
      decision === "REJECT" || acceptedQty === 0
        ? "Setoran ditolak QC."
        : `Verifikasi disimpan! ${acceptedQty} ${updated.unit} diterima (Rp${Number(updated.total_wage).toLocaleString("id-ID")}) masuk antrean payroll.`;

    return Response.json({ data: updated, message });
  } catch (error) {
    return handleApiError(error);
  }
}
