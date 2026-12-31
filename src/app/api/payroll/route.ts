import { ApiError, errorResponse, handleApiError } from "@/lib/server/http";
import { fetchAllRows, getSupabaseAdmin } from "@/lib/server/supabase";
import { getWorkspaceId } from "@/lib/server/env";
import {
  addDays,
  formatPeriodLabel,
  isValidIsoDate,
  startOfWeekMonday,
  todayJakarta,
} from "@/lib/server/date";

export const dynamic = "force-dynamic";

const VERIFIED_STATUSES = ["Diverifikasi", "Diverifikasi HITL", "Masuk payroll", "Dibayar"];

interface SubmissionRow {
  worker_id: string;
  work_date: string;
  status: string;
  total_wage: number | string;
  accepted_qty: number;
}

interface AdjustmentRow {
  id: string;
  worker_id: string;
  period_start: string;
  period_end: string;
  kind: "bonus" | "potongan" | "kasbon";
  amount: number | string;
  notes: string | null;
}

interface KasbonRow {
  worker_id: string;
  entry_type: "pinjaman" | "cicilan";
  amount: number | string;
}

/**
 * GET /api/payroll?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD
 * Kartu 4 periode mingguan terakhir + rincian upah, bonus, potongan, kasbon & net per pekerja.
 */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const startParam = url.searchParams.get("start_date");
    const endParam = url.searchParams.get("end_date");

    if (startParam !== null && !isValidIsoDate(startParam)) {
      throw new ApiError("Format start_date tidak valid. Gunakan YYYY-MM-DD.", 400);
    }
    if (endParam !== null && !isValidIsoDate(endParam)) {
      throw new ApiError("Format end_date tidak valid. Gunakan YYYY-MM-DD.", 400);
    }

    const today = todayJakarta();
    const selStart = startParam ?? startOfWeekMonday(today);
    const selEnd = endParam ?? addDays(selStart, 6);
    if (selStart > selEnd) {
      throw new ApiError("start_date tidak boleh lebih besar dari end_date.", 400);
    }

    const periodsBase = Array.from({ length: 4 }, (_, i) => {
      const start = startOfWeekMonday(addDays(today, -7 * i));
      const end = addDays(start, 6);
      return { start, end };
    }).reverse();

    const firstStart = periodsBase[0].start < selStart ? periodsBase[0].start : selStart;
    const lastEnd = periodsBase[periodsBase.length - 1].end > selEnd ? periodsBase[periodsBase.length - 1].end : selEnd;

    const supabase = getSupabaseAdmin();
    const workspaceId = getWorkspaceId();

    const [subsRes, workersRes, adjRes, kasbonRes] = await Promise.all([
      fetchAllRows<SubmissionRow>((from, to) =>
        supabase
          .from("job_submissions")
          .select("id, worker_id, work_date, status, total_wage, accepted_qty")
          .eq("workspace_id", workspaceId)
          .gte("work_date", firstStart)
          .lte("work_date", lastEnd)
          .order("work_date", { ascending: true })
          .order("id", { ascending: true })
          .range(from, to),
      ),
      supabase
        .from("workers")
        .select("id, name")
        .eq("workspace_id", workspaceId),
      supabase
        .from("payroll_adjustments")
        .select("id, worker_id, period_start, period_end, kind, amount, notes")
        .eq("workspace_id", workspaceId)
        .lte("period_start", lastEnd)
        .gte("period_end", firstStart),
      fetchAllRows<KasbonRow>((from, to) =>
        supabase
          .from("kasbon_entries")
          .select("id, worker_id, entry_type, amount")
          .eq("workspace_id", workspaceId)
          .order("id", { ascending: true })
          .range(from, to),
      ),
    ]);

    if (subsRes.error || workersRes.error || adjRes.error || kasbonRes.error) {
      console.error(
        "[GET /api/payroll] db error:",
        subsRes.error ?? workersRes.error ?? adjRes.error ?? kasbonRes.error,
      );
      return errorResponse("Gagal mengambil data payroll.", 500);
    }

    const subs = subsRes.data;
    const adjustments = (adjRes.data ?? []) as AdjustmentRow[];
    const workerNames = new Map<string, string>(
      (workersRes.data ?? []).map((w) => [w.id as string, w.name as string]),
    );

    const kasbonBalanceByWorker = new Map<string, number>();
    for (const entry of kasbonRes.data) {
      const cur = kasbonBalanceByWorker.get(entry.worker_id) ?? 0;
      const amt = Number(entry.amount) || 0;
      kasbonBalanceByWorker.set(entry.worker_id, cur + (entry.entry_type === "pinjaman" ? amt : -amt));
    }

    const overlapsPeriod = (a: AdjustmentRow, start: string, end: string) =>
      a.period_start <= end && a.period_end >= start;

    const periods = periodsBase.map(({ start, end }) => {
      const rows = subs.filter((r) => r.work_date >= start && r.work_date <= end);
      const verified = rows.filter((r) => VERIFIED_STATUSES.includes(r.status));
      const baseWage = verified.reduce((acc, r) => acc + (Number(r.total_wage) || 0), 0);

      let adjNet = 0;
      for (const adj of adjustments) {
        if (!overlapsPeriod(adj, start, end)) continue;
        const amt = Number(adj.amount) || 0;
        adjNet += adj.kind === "bonus" ? amt : -amt;
      }

      const workerCount = new Set(rows.map((r) => r.worker_id)).size;
      const allPaid = rows.length > 0 && rows.every((r) => r.status === "Dibayar" || r.status === "Ditolak QC");
      const status = rows.length === 0 ? "Belum ada data" : allPaid ? "Dibayar & Terkunci" : "Siap Bayar";
      return {
        label: `${formatPeriodLabel(start, end)} (Mingguan)`,
        start_date: start,
        end_date: end,
        total_wage: Math.max(0, baseWage + adjNet),
        worker_count: workerCount,
        job_count: rows.length,
        status,
        active: start === selStart && end === selEnd,
      };
    });

    const selectedRows = subs.filter((r) => r.work_date >= selStart && r.work_date <= selEnd && r.status !== "Ditolak QC");
    const byWorker = new Map<
      string,
      {
        upah: number;
        bonus: number;
        potongan: number;
        kasbon: number;
        statuses: string[];
        adjustments: Array<{ id: string; kind: string; amount: number; notes: string | null }>;
      }
    >();

    const ensureEntry = (workerId: string) => {
      let entry = byWorker.get(workerId);
      if (!entry) {
        entry = { upah: 0, bonus: 0, potongan: 0, kasbon: 0, statuses: [], adjustments: [] };
        byWorker.set(workerId, entry);
      }
      return entry;
    };

    for (const row of selectedRows) {
      const entry = ensureEntry(row.worker_id);
      entry.upah += Number(row.total_wage) || 0;
      entry.statuses.push(row.status);
    }

    for (const adj of adjustments) {
      if (!overlapsPeriod(adj, selStart, selEnd)) continue;
      const entry = ensureEntry(adj.worker_id);
      const amt = Number(adj.amount) || 0;
      if (adj.kind === "bonus") entry.bonus += amt;
      else if (adj.kind === "potongan") entry.potongan += amt;
      else if (adj.kind === "kasbon") entry.kasbon += amt;
      entry.adjustments.push({ id: adj.id, kind: adj.kind, amount: amt, notes: adj.notes });
    }

    const rows = Array.from(byWorker.entries())
      .map(([workerId, agg]) => ({
        worker_id: workerId,
        worker_name: workerNames.get(workerId) ?? "Pekerja",
        upah: agg.upah,
        bonus: agg.bonus,
        potongan: agg.potongan,
        kasbon: agg.kasbon,
        sisa_kasbon: Math.max(0, kasbonBalanceByWorker.get(workerId) ?? 0),
        net: agg.upah + agg.bonus - agg.potongan - agg.kasbon,
        paid: agg.statuses.length > 0 && agg.statuses.every((s) => s === "Dibayar"),
        adjustments: agg.adjustments,
      }))
      .sort((a, b) => b.net - a.net);

    return Response.json({
      periods,
      selected: {
        start_date: selStart,
        end_date: selEnd,
        label: formatPeriodLabel(selStart, selEnd),
        rows,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
