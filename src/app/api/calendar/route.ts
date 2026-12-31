import { ApiError, errorResponse, handleApiError } from "@/lib/server/http";
import { fetchAllRows, getSupabaseAdmin } from "@/lib/server/supabase";
import { getWorkspaceId } from "@/lib/server/env";
import { addDays, endOfMonth, formatPeriodLabel, startOfWeekMonday, todayJakarta } from "@/lib/server/date";

export const dynamic = "force-dynamic";

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const VERIFIED_STATUSES = ["Diverifikasi", "Diverifikasi HITL", "Masuk payroll", "Dibayar"];

interface SubmissionRow {
  id: string;
  work_date: string;
  status: string;
  accepted_qty: number;
  total_wage: number | string;
}

/**
 * GET /api/calendar?month=YYYY-MM
 * Mengembalikan ringkasan setoran harian, periode payroll mingguan yang berakhir di bulan tersebut,
 * dan tarif efektif dalam bulan tersebut.
 */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const today = todayJakarta();
    const monthParam = url.searchParams.get("month") ?? today.slice(0, 7);

    if (!MONTH_RE.test(monthParam)) {
      throw new ApiError("Format month tidak valid. Gunakan YYYY-MM.", 400);
    }

    const monthStart = `${monthParam}-01`;
    const monthEnd = endOfMonth(monthStart);

    // Pastikan kita ambil juga hari-hari awal minggu pertama jika lintas bulan
    const queryStart = startOfWeekMonday(monthStart);
    const queryEnd = monthEnd;

    const supabase = getSupabaseAdmin();
    const workspaceId = getWorkspaceId();

    const [subsRes, ratesRes] = await Promise.all([
      fetchAllRows<SubmissionRow>((from, to) =>
        supabase
          .from("job_submissions")
          .select("id, work_date, status, accepted_qty, total_wage")
          .eq("workspace_id", workspaceId)
          .neq("status", "Draft")
          .gte("work_date", queryStart)
          .lte("work_date", queryEnd)
          .order("work_date", { ascending: true })
          .order("id", { ascending: true })
          .range(from, to),
      ),
      supabase
        .from("job_rates")
        .select("id, job_name, sector, effective_date, is_active")
        .eq("workspace_id", workspaceId)
        .eq("is_active", true)
        .gte("effective_date", monthStart)
        .lte("effective_date", monthEnd)
        .order("effective_date", { ascending: true }),
    ]);

    if (subsRes.error || ratesRes.error) {
      console.error("[GET /api/calendar] db error:", subsRes.error ?? ratesRes.error);
      return errorResponse("Gagal mengambil jadwal kalender.", 500);
    }

    const dailyMap = new Map<
      string,
      { total: number; pending: number; verified: number; total_wage: number }
    >();

    for (const row of subsRes.data) {
      if (row.work_date < monthStart || row.work_date > monthEnd) continue;
      const entry = dailyMap.get(row.work_date) ?? {
        total: 0,
        pending: 0,
        verified: 0,
        total_wage: 0,
      };
      entry.total += 1;
      if (row.status === "Dikirim") entry.pending += 1;
      if (VERIFIED_STATUSES.includes(row.status)) {
        entry.verified += 1;
        entry.total_wage += Number(row.total_wage) || 0;
      }
      dailyMap.set(row.work_date, entry);
    }

    // Hitung semua periode mingguan (Senin-Minggu) yang hari tutup bukunya (Minggu) di bulan ini
    const periods: Array<{
      label: string;
      start_date: string;
      end_date: string;
      status: string;
      total_wage: number;
      job_count: number;
    }> = [];
    let cursor = startOfWeekMonday(monthStart);
    while (cursor <= monthEnd) {
      const end = addDays(cursor, 6);
      if (end >= monthStart && end <= monthEnd) {
        const rows = subsRes.data.filter((r) => r.work_date >= cursor && r.work_date <= end);
        const verified = rows.filter((r) => VERIFIED_STATUSES.includes(r.status));
        const totalWage = verified.reduce((acc, r) => acc + (Number(r.total_wage) || 0), 0);
        const allPaid =
          rows.length > 0 && rows.every((r) => r.status === "Dibayar" || r.status === "Ditolak QC");
        const status =
          rows.length === 0
            ? "Belum ada data"
            : allPaid
              ? "Dibayar & Terkunci"
              : "Siap Bayar";
        periods.push({
          label: `${formatPeriodLabel(cursor, end)} (Mingguan)`,
          start_date: cursor,
          end_date: end,
          status,
          total_wage: totalWage,
          job_count: rows.length,
        });
      }
      cursor = addDays(cursor, 7);
    }

    const daily = Array.from(dailyMap.entries()).map(([date, stats]) => ({
      date,
      ...stats,
    }));

    return Response.json({
      month: monthParam,
      today,
      daily,
      periods,
      rates: (ratesRes.data ?? []).map((r) => ({
        id: r.id,
        job_name: r.job_name,
        sector: r.sector,
        effective_date: r.effective_date,
        status: r.effective_date > today ? "Terjadwal" : "Aktif",
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
