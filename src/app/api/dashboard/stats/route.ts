import { ApiError, errorResponse, handleApiError } from "@/lib/server/http";
import { fetchAllRows, getSupabaseAdmin } from "@/lib/server/supabase";
import { getWorkspaceId } from "@/lib/server/env";
import {
  addDays,
  dayLabel,
  diffDays,
  eachDay,
  endOfMonth,
  formatDayMonth,
  formatPeriodLabel,
  isValidIsoDate,
  startOfMonth,
  startOfWeekMonday,
  todayJakarta,
} from "@/lib/server/date";

export const dynamic = "force-dynamic";

const MAX_RANGE_DAYS = 366;
const WEEKDAYS = 7;

interface SubmissionRow {
  work_date: string;
  accepted_qty: number;
  worker_id: string;
  status: string;
}

/**
 * GET /api/dashboard/stats
 * Query: timeframe (weekly | monthly, default weekly), start_date, end_date,
 *        mode (output | worker, default output)
 */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const timeframe = url.searchParams.get("timeframe") ?? "weekly";
    const mode = url.searchParams.get("mode") ?? "output";
    const startParam = url.searchParams.get("start_date");
    const endParam = url.searchParams.get("end_date");

    if (timeframe !== "weekly" && timeframe !== "monthly") {
      throw new ApiError("Parameter timeframe hanya boleh weekly atau monthly.", 400);
    }
    if (mode !== "output" && mode !== "worker") {
      throw new ApiError("Parameter mode hanya boleh output atau worker.", 400);
    }
    if (startParam !== null && !isValidIsoDate(startParam)) {
      throw new ApiError("Format start_date tidak valid. Gunakan YYYY-MM-DD.", 400);
    }
    if (endParam !== null && !isValidIsoDate(endParam)) {
      throw new ApiError("Format end_date tidak valid. Gunakan YYYY-MM-DD.", 400);
    }

    const today = todayJakarta();
    let startDate: string;
    let endDate: string;

    if (timeframe === "weekly") {
      if (startParam && endParam) {
        startDate = startParam;
        endDate = endParam;
      } else if (startParam) {
        startDate = startParam;
        endDate = addDays(startParam, WEEKDAYS - 1);
      } else if (endParam) {
        startDate = startOfWeekMonday(endParam);
        endDate = endParam;
      } else {
        startDate = startOfWeekMonday(today);
        endDate = addDays(startDate, WEEKDAYS - 1);
      }
    } else {
      if (startParam && endParam) {
        startDate = startParam;
        endDate = endParam;
      } else if (startParam) {
        startDate = startParam;
        endDate = endOfMonth(startParam);
      } else if (endParam) {
        startDate = startOfMonth(endParam);
        endDate = endParam;
      } else {
        startDate = startOfMonth(today);
        endDate = endOfMonth(today);
      }
    }

    if (startDate > endDate) {
      throw new ApiError("start_date tidak boleh lebih besar dari end_date.", 400);
    }
    const rangeDays = diffDays(endDate, startDate) + 1;
    if (rangeDays > MAX_RANGE_DAYS) {
      throw new ApiError(`Rentang tanggal maksimal ${MAX_RANGE_DAYS} hari.`, 400);
    }

    // Ambil satu hari sebelumnya untuk menghitung delta_pct hari pertama.
    const queryStart = addDays(startDate, -1);

    const supabase = getSupabaseAdmin();
    const workspaceId = getWorkspaceId();

    const { data, error } = await fetchAllRows<SubmissionRow>((from, to) =>
      supabase
        .from("job_submissions")
        .select("id, work_date, accepted_qty, worker_id, status")
        .eq("workspace_id", workspaceId)
        .neq("status", "Draft")
        .gte("work_date", queryStart)
        .lte("work_date", endDate)
        .order("work_date", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to),
    );

    if (error) {
      console.error("[GET /api/dashboard/stats] db error:", error);
      return errorResponse("Gagal mengambil statistik dashboard.", 500);
    }

    const rows = data;
    const outputByDate = new Map<string, number>();
    const workersByDate = new Map<string, Set<string>>();

    for (const row of rows) {
      const accepted = Number(row.accepted_qty) || 0;
      outputByDate.set(row.work_date, (outputByDate.get(row.work_date) ?? 0) + accepted);
      if (accepted > 0) {
        let set = workersByDate.get(row.work_date);
        if (!set) {
          set = new Set<string>();
          workersByDate.set(row.work_date, set);
        }
        set.add(row.worker_id);
      }
    }

    const valueFor = (date: string): number => {
      if (mode === "output") return outputByDate.get(date) ?? 0;
      return workersByDate.get(date)?.size ?? 0;
    };

    const series = eachDay(startDate, endDate).map((iso) => {
      const value = valueFor(iso);
      const previous = valueFor(addDays(iso, -1));
      let deltaPct: number;
      if (previous > 0) {
        deltaPct = Math.round(((value - previous) / previous) * 100);
      } else {
        deltaPct = value > 0 ? 100 : 0;
      }
      return {
        day_label: dayLabel(iso),
        date_label: formatDayMonth(iso),
        iso_date: iso,
        value,
        delta_pct: deltaPct,
      };
    });

    return Response.json({
      period_label: formatPeriodLabel(startDate, endDate),
      timeframe,
      mode,
      series,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
