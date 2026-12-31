import { ApiError, errorResponse, handleApiError } from "@/lib/server/http";
import { fetchAllRows, getSupabaseAdmin } from "@/lib/server/supabase";
import { getWorkspaceId } from "@/lib/server/env";
import {
  endOfMonth,
  formatPeriodLabel,
  todayJakarta,
} from "@/lib/server/date";

export const dynamic = "force-dynamic";

const VERIFIED_STATUSES = ["Diverifikasi", "Diverifikasi HITL", "Masuk payroll", "Dibayar"];
const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

interface MonthBucket {
  key: string;
  month_label: string;
  label: string;
  total_wage: number;
  total_output: number;
}

/**
 * GET /api/reports/trend?months=6
 * Tren total upah & output per bulan untuk beberapa bulan terakhir.
 */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const monthsParam = url.searchParams.get("months");
    const monthsCount = monthsParam === null ? 6 : Number(monthsParam);
    if (!Number.isInteger(monthsCount) || monthsCount < 1 || monthsCount > 12) {
      throw new ApiError("Parameter months harus bilangan bulat 1 sampai 12.", 400);
    }

    const today = todayJakarta();
    const [curYear, curMonth] = today.split("-").map(Number);

    const buckets: MonthBucket[] = [];
    for (let i = monthsCount - 1; i >= 0; i--) {
      const d = new Date(Date.UTC(curYear, curMonth - 1 - i, 1));
      const y = d.getUTCFullYear();
      const m = d.getUTCMonth() + 1;
      const key = `${y}-${String(m).padStart(2, "0")}`;
      const start = `${key}-01`;
      buckets.push({
        key,
        month_label: MONTH_SHORT[m - 1],
        label: `${MONTH_SHORT[m - 1]} ${y}`,
        total_wage: 0,
        total_output: 0,
        // simpan start/end sementara di properti non-export via map terpisah di bawah
      });
      (buckets[buckets.length - 1] as MonthBucket & { start: string; end: string }).start = start;
      (buckets[buckets.length - 1] as MonthBucket & { start: string; end: string }).end = endOfMonth(start);
    }

    const firstStart = (buckets[0] as MonthBucket & { start: string }).start;
    const lastEnd = endOfMonth(today);
    const supabase = getSupabaseAdmin();
    const workspaceId = getWorkspaceId();

    const { data, error } = await fetchAllRows<{
      work_date: string;
      accepted_qty: number;
      total_wage: number | string;
    }>((from, to) =>
      supabase
        .from("job_submissions")
        .select("id, work_date, accepted_qty, total_wage, status")
        .eq("workspace_id", workspaceId)
        .in("status", VERIFIED_STATUSES)
        .gte("work_date", firstStart)
        .lte("work_date", lastEnd)
        .order("work_date", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to),
    );

    if (error) {
      console.error("[GET /api/reports/trend] db error:", error);
      return errorResponse("Gagal mengambil tren laporan.", 500);
    }

    const byKey = new Map(buckets.map((b) => [b.key, b]));
    for (const row of data) {
      const bucket = byKey.get(row.work_date.slice(0, 7));
      if (!bucket) continue;
      bucket.total_wage += Number(row.total_wage) || 0;
      bucket.total_output += Number(row.accepted_qty) || 0;
    }

    return Response.json({
      period_label: formatPeriodLabel(firstStart, endOfMonth(today)),
      months: buckets.map((b) => ({
        key: b.key,
        month_label: b.month_label,
        label: b.label,
        total_wage: b.total_wage,
        total_output: b.total_output,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
