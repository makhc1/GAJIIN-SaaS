import { ApiError, errorResponse, handleApiError } from "@/lib/server/http";
import { fetchAllRows, getSupabaseAdmin } from "@/lib/server/supabase";
import { getWorkspaceId } from "@/lib/server/env";
import {
  addDays,
  diffDays,
  endOfMonth,
  formatPeriodLabel,
  isValidIsoDate,
  startOfMonth,
  startOfWeekMonday,
  todayJakarta,
} from "@/lib/server/date";

export const dynamic = "force-dynamic";

const VERIFIED_STATUSES = ["Diverifikasi", "Diverifikasi HITL", "Masuk payroll", "Dibayar"];

interface SubmissionRow {
  id: string;
  work_date: string;
  sector: string;
  status: string;
  accepted_qty: number;
  total_wage: number | string;
}

interface WorkerRow {
  id: string;
  status: string;
  created_at: string;
}

function deltaPct(current: number, previous: number): number {
  if (previous > 0) return Math.round(((current - previous) / previous) * 100);
  return current > 0 ? 100 : 0;
}

function sumWage(rows: SubmissionRow[], statuses?: string[]): number {
  let total = 0;
  for (const row of rows) {
    if (statuses && !statuses.includes(row.status)) continue;
    total += Number(row.total_wage) || 0;
  }
  return total;
}

function rangeStats(rows: SubmissionRow[], start: string, end: string) {
  const inRange = rows.filter((r) => r.work_date >= start && r.work_date <= end);
  const completed = inRange.filter(
    (r) => VERIFIED_STATUSES.includes(r.status) && Number(r.accepted_qty) > 0,
  );
  return { total: inRange.length, completed: completed.length };
}

/**
 * GET /api/dashboard/summary
 * Query opsional: timeframe (weekly | monthly), start_date, end_date
 * Ringkasan KPI untuk kartu dashboard + hitungan rentang "Job selesai".
 */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const timeframe = url.searchParams.get("timeframe") ?? "weekly";
    const startParam = url.searchParams.get("start_date");
    const endParam = url.searchParams.get("end_date");

    if (timeframe !== "weekly" && timeframe !== "monthly") {
      throw new ApiError("Parameter timeframe hanya boleh weekly atau monthly.", 400);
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
        endDate = addDays(startParam, 6);
      } else if (endParam) {
        startDate = startOfWeekMonday(endParam);
        endDate = endParam;
      } else {
        startDate = startOfWeekMonday(today);
        endDate = addDays(startDate, 6);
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

    const rangeLength = diffDays(endDate, startDate) + 1;
    const prevEnd = addDays(startDate, -1);
    const prevStart = addDays(prevEnd, -(rangeLength - 1));

    const supabase = getSupabaseAdmin();
    const workspaceId = getWorkspaceId();

    const monthPrevStart = addDays(
      startOfMonth(today),
      -diffDays(today, startOfMonth(today)) - 1,
    );
    const earliestDate = [prevStart, addDays(today, -13), monthPrevStart].sort()[0];

    const [subsRes, workersRes] = await Promise.all([
      fetchAllRows<SubmissionRow>((from, to) =>
        supabase
          .from("job_submissions")
          .select("id, work_date, sector, status, accepted_qty, total_wage")
          .eq("workspace_id", workspaceId)
          .neq("status", "Draft")
          .gte("work_date", earliestDate)
          .order("work_date", { ascending: true })
          .order("id", { ascending: true })
          .range(from, to),
      ),
      fetchAllRows<WorkerRow>((from, to) =>
        supabase
          .from("workers")
          .select("id, status, created_at")
          .eq("workspace_id", workspaceId)
          .order("id", { ascending: true })
          .range(from, to),
      ),
    ]);

    if (subsRes.error || workersRes.error) {
      console.error("[GET /api/dashboard/summary] db error:", subsRes.error ?? workersRes.error);
      return errorResponse("Gagal mengambil ringkasan dashboard.", 500);
    }

    const subs = subsRes.data;
    const workers = workersRes.data;

    const currentRows = subs.filter((r) => r.work_date >= startDate && r.work_date <= endDate);
    const prevRows = subs.filter((r) => r.work_date >= prevStart && r.work_date <= prevEnd);

    const totalUpah = sumWage(currentRows, VERIFIED_STATUSES);
    const totalUpahPrev = sumWage(prevRows, VERIFIED_STATUSES);
    const sudahDibayar = sumWage(currentRows, ["Dibayar"]);
    const sudahDibayarPrev = sumWage(prevRows, ["Dibayar"]);

    const activeWorkers = workers.filter((w) => w.status === "Aktif");
    const pekerjaBaru = activeWorkers.filter((w) => {
      const createdDate = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Jakarta",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date(w.created_at));
      return createdDate >= startDate && createdDate <= endDate;
    }).length;

    const windows = [
      { key: "24h", start: today, end: today, prevStart: addDays(today, -1), prevEnd: addDays(today, -1) },
      { key: "3d", start: addDays(today, -2), end: today, prevStart: addDays(today, -5), prevEnd: addDays(today, -3) },
      { key: "week", start: addDays(today, -6), end: today, prevStart: addDays(today, -13), prevEnd: addDays(today, -7) },
      { key: "month", start: startOfMonth(today), end: today, prevStart: addDays(startOfMonth(today), -diffDays(today, startOfMonth(today)) - 1), prevEnd: addDays(startOfMonth(today), -1) },
    ] as const;

    const jobRanges: Record<string, { count: number; badge: string; pct: number; today: string }> = {};
    for (const w of windows) {
      const cur = rangeStats(subs, w.start, w.end);
      const prev = rangeStats(subs, w.prevStart, w.prevEnd);
      const todayCount = subs.filter(
        (r) =>
          r.work_date === today &&
          VERIFIED_STATUSES.includes(r.status) &&
          Number(r.accepted_qty) > 0,
      ).length;
      const delta = deltaPct(cur.completed, prev.completed);
      jobRanges[w.key] = {
        count: cur.completed,
        badge: `${delta >= 0 ? "+" : ""}${delta}%`,
        pct: cur.total > 0 ? Math.round((cur.completed / cur.total) * 100) : 0,
        today: `+${todayCount} hari ini`,
      };
    }

    const sectorCounts = new Map<string, { jobs: number; wage: number; workers: number }>();
    for (const s of ["Konveksi", "Agensi konten", "Kurir lokal"]) {
      sectorCounts.set(s, { jobs: 0, wage: 0, workers: 0 });
    }
    for (const row of currentRows) {
      const entry = sectorCounts.get(row.sector) ?? { jobs: 0, wage: 0, workers: 0 };
      entry.jobs += 1;
      if (VERIFIED_STATUSES.includes(row.status)) {
        entry.wage += Number(row.total_wage) || 0;
      }
      sectorCounts.set(row.sector, entry);
    }
    const sectors = Array.from(sectorCounts.entries()).map(([sector, stats]) => ({
      sector,
      jobs: stats.jobs,
      total_wage: stats.wage,
    }));

    return Response.json({
      period: {
        start_date: startDate,
        end_date: endDate,
        label: formatPeriodLabel(startDate, endDate),
      },
      timeframe,
      total_upah: totalUpah,
      total_upah_delta_pct: deltaPct(totalUpah, totalUpahPrev),
      sudah_dibayar: sudahDibayar,
      sudah_dibayar_delta_pct: deltaPct(sudahDibayar, sudahDibayarPrev),
      pekerja_aktif: activeWorkers.length,
      pekerja_baru: pekerjaBaru,
      job_ranges: jobRanges,
      sectors,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
