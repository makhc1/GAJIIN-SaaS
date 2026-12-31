import { ApiError, errorResponse, handleApiError, readJsonBody } from "@/lib/server/http";
import { getSupabaseAdmin } from "@/lib/server/supabase";
import { getWorkspaceId } from "@/lib/server/env";
import { formatDateShort, isValidIsoDate, todayJakarta } from "@/lib/server/date";

export const dynamic = "force-dynamic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ENTRY_TYPES = ["pinjaman", "cicilan"] as const;

/**
 * GET /api/kasbon?worker_id=uuid
 * Riwayat kasbon + saldo sisa kasbon pekerja.
 */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const workerId = url.searchParams.get("worker_id");
    if (workerId !== null && !UUID_RE.test(workerId)) {
      throw new ApiError("worker_id tidak valid (harus UUID).", 400);
    }

    let query = getSupabaseAdmin()
      .from("kasbon_entries")
      .select("id, worker_id, entry_type, amount, adjustment_id, notes, entry_date, created_at, workers(name)")
      .eq("workspace_id", getWorkspaceId())
      .order("entry_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (workerId) query = query.eq("worker_id", workerId);

    const { data, error } = await query;
    if (error) {
      console.error("[GET /api/kasbon] db error:", error);
      return errorResponse("Gagal mengambil riwayat kasbon.", 500);
    }

    let balance = 0;
    const rows = (data ?? []).map((row) => {
      const amt = Number(row.amount) || 0;
      balance += row.entry_type === "pinjaman" ? amt : -amt;
      const w = row.workers as { name?: string } | { name?: string }[] | null;
      const workerName = Array.isArray(w) ? (w[0]?.name ?? "-") : (w?.name ?? "-");
      return {
        id: row.id,
        worker_id: row.worker_id,
        worker_name: workerName,
        entry_type: row.entry_type,
        amount: amt,
        adjustment_id: row.adjustment_id,
        notes: row.notes,
        entry_date: row.entry_date,
        date_label: isValidIsoDate(row.entry_date) ? formatDateShort(row.entry_date) : row.entry_date,
      };
    });

    return Response.json({
      data: rows,
      balance: Math.max(0, balance),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/kasbon
 * Body: { worker_id, entry_type: 'pinjaman' | 'cicilan', amount, notes?, entry_date? }
 */
export async function POST(request: Request) {
  try {
    const body = await readJsonBody(request);
    const workerId = typeof body.worker_id === "string" ? body.worker_id.trim() : "";
    const entryType = typeof body.entry_type === "string" ? body.entry_type.trim().toLowerCase() : "pinjaman";
    const amount = body.amount;

    if (!UUID_RE.test(workerId)) throw new ApiError("worker_id tidak valid (harus UUID).", 400);
    if (!ENTRY_TYPES.includes(entryType as (typeof ENTRY_TYPES)[number])) {
      throw new ApiError("entry_type harus pinjaman atau cicilan.", 400);
    }
    if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
      throw new ApiError("amount harus angka lebih dari 0.", 400);
    }

    let entryDate = todayJakarta();
    if (body.entry_date !== undefined && body.entry_date !== null) {
      if (typeof body.entry_date !== "string" || !isValidIsoDate(body.entry_date)) {
        throw new ApiError("entry_date tidak valid. Gunakan YYYY-MM-DD.", 400);
      }
      entryDate = body.entry_date;
    }

    let notes: string | null = null;
    if (body.notes !== undefined && body.notes !== null) {
      if (typeof body.notes !== "string") throw new ApiError("notes harus berupa teks.", 400);
      if (body.notes.length > 500) throw new ApiError("notes maksimal 500 karakter.", 400);
      notes = body.notes.trim() || null;
    }

    const supabase = getSupabaseAdmin();
    const workspaceId = getWorkspaceId();

    const { data: worker, error: workerError } = await supabase
      .from("workers")
      .select("id")
      .eq("workspace_id", workspaceId)
      .eq("id", workerId)
      .maybeSingle();

    if (workerError) {
      console.error("[POST /api/kasbon] worker lookup error:", workerError);
      return errorResponse("Gagal memvalidasi pekerja.", 500);
    }
    if (!worker) throw new ApiError("Pekerja tidak ditemukan.", 404);

    // Hitung saldo saat ini untuk validasi cicilan manual
    const { data: ledger, error: ledgerError } = await supabase
      .from("kasbon_entries")
      .select("entry_type, amount")
      .eq("workspace_id", workspaceId)
      .eq("worker_id", workerId);

    if (ledgerError) {
      console.error("[POST /api/kasbon] ledger error:", ledgerError);
      return errorResponse("Gagal menghitung saldo kasbon.", 500);
    }

    const currentBalance = (ledger ?? []).reduce(
      (acc, r) => acc + (r.entry_type === "pinjaman" ? Number(r.amount) : -Number(r.amount)),
      0,
    );

    const roundedAmount = Math.round(amount);
    if (entryType === "cicilan" && roundedAmount > currentBalance) {
      throw new ApiError(
        `Cicilan melebihi sisa kasbon pekerja (sisa: Rp${Math.max(0, currentBalance).toLocaleString("id-ID")}).`,
        400,
      );
    }

    const { data: inserted, error: insertError } = await supabase
      .from("kasbon_entries")
      .insert({
        workspace_id: workspaceId,
        worker_id: workerId,
        entry_type: entryType,
        amount: roundedAmount,
        notes,
        entry_date: entryDate,
      })
      .select("id, worker_id, entry_type, amount, notes, entry_date")
      .single();

    if (insertError || !inserted) {
      console.error("[POST /api/kasbon] insert error:", insertError);
      return errorResponse("Gagal mencatat kasbon.", 500);
    }

    const newBalance = entryType === "pinjaman" ? currentBalance + roundedAmount : currentBalance - roundedAmount;

    return Response.json(
      {
        data: {
          ...inserted,
          amount: Number(inserted.amount),
          sisa_kasbon: Math.max(0, newBalance),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
