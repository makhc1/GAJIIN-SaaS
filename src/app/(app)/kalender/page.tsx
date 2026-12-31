"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { apiFetch } from "@/lib/client-api";
import { daysInMonth, formatDateLongId, formatMonthId, rupiah, todayIsoJakarta } from "@/lib/format";
import type { BadgeTone } from "@/lib/data";

const DAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

const CHIP_CLASS: Record<BadgeTone, string> = {
  success: "bg-mint-bg text-mint-text",
  warning: "bg-warning-bg text-warning-text",
  danger: "bg-red-bg text-red-text",
  info: "bg-track text-navy",
  neutral: "bg-track text-light-on-surface-variant",
  navy: "bg-navy text-light-on-primary",
};

interface DailyStat {
  date: string;
  total: number;
  pending: number;
  verified: number;
  total_wage: number;
}

interface PayrollPeriod {
  label: string;
  start_date: string;
  end_date: string;
  status: string;
  total_wage: number;
  job_count: number;
}

interface RateApi {
  id: string;
  job_name: string;
  sector: string;
  effective_date: string;
  status: string;
}

interface CalendarResponse {
  month: string;
  today: string;
  daily: DailyStat[];
  periods: PayrollPeriod[];
  rates: RateApi[];
}

interface DayEvent {
  label: string;
  tone: BadgeTone;
}

interface AgendaItem {
  id: string;
  date: string;
  title: string;
  meta?: string;
  tag: string;
  tone: BadgeTone;
}

function shiftMonth(ym: string, delta: number): string {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Halaman Kalender Operasional — navigasi bulan, ringkasan setoran harian, payroll, dan tarif. */
export default function KalenderPage() {
  const today = todayIsoJakarta();
  const [monthValue, setMonthValue] = useState(today.slice(0, 7));
  const [data, setData] = useState<CalendarResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (month: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<CalendarResponse>(`/api/calendar?month=${encodeURIComponent(month)}`);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat jadwal operasional.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(monthValue);
  }, [load, monthValue]);

  const { agenda, cells } = useMemo(() => {
    const [year, month] = monthValue.split("-").map(Number);
    const map = new Map<string, DayEvent[]>();
    const allAgenda: AgendaItem[] = [];

    const addEvent = (date: string, label: string, tone: BadgeTone) => {
      const list = map.get(date) ?? [];
      list.push({ label, tone });
      map.set(date, list);
    };

    for (const d of data?.daily ?? []) {
      if (d.pending > 0) {
        addEvent(d.date, `${d.pending} QC`, "warning");
      } else if (d.total > 0) {
        addEvent(d.date, `${d.total} job`, "info");
      }
    }

    for (const period of data?.periods ?? []) {
      if (period.status === "Dibayar & Terkunci") {
        addEvent(period.end_date, "Gajian", "success");
        allAgenda.push({
          id: `payroll-paid-${period.start_date}`,
          date: period.end_date,
          title: `Gajian ${period.label}`,
          meta: `${rupiah(period.total_wage)} · ${period.job_count} job`,
          tag: "Payroll",
          tone: "success",
        });
      } else if (period.status === "Siap Bayar") {
        addEvent(period.end_date, "Tutup Buku", "warning");
        allAgenda.push({
          id: `payroll-close-${period.start_date}`,
          date: period.end_date,
          title: `Tutup Buku ${period.label}`,
          meta: `${rupiah(period.total_wage)} · ${period.job_count} job`,
          tag: "Payroll",
          tone: "warning",
        });
      }
    }

    for (const rate of data?.rates ?? []) {
      addEvent(rate.effective_date, "Tarif Baru", "info");
      allAgenda.push({
        id: `rate-${rate.id}`,
        date: rate.effective_date,
        title: `Tarif: ${rate.job_name}`,
        meta: rate.sector,
        tag: "Tarif",
        tone: "info",
      });
    }

    const sortedAgenda = allAgenda
      .sort((a, b) => (a.date === b.date ? a.title.localeCompare(b.title) : a.date.localeCompare(b.date)))
      .map((item) => ({
        ...item,
        tag: item.date === today ? "Hari ini" : item.tag,
        tone: item.date === today ? ("navy" as BadgeTone) : item.tone,
      }));

    const totalDays = daysInMonth(year, month);
    const firstDow = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const leading = (firstDow + 6) % 7;

    const monthCells = Array.from({ length: totalDays }, (_, index) => {
      const day = index + 1;
      const iso = `${monthValue}-${String(day).padStart(2, "0")}`;
      const events = map.get(iso) ?? [];
      const stat = data?.daily.find((d) => d.date === iso);
      return {
        day,
        iso,
        highlighted: iso === today,
        event: events[0],
        extraCount: Math.max(0, events.length - 1),
        title: stat
          ? `${iso}: ${stat.total} job (${stat.pending} menunggu QC, ${rupiah(stat.total_wage)})`
          : iso,
      };
    });

    return { agenda: sortedAgenda, cells: { leading, monthCells } };
  }, [data, monthValue, today]);

  return (
    <main className="flex flex-col gap-gutter-lg pt-gutter-sm pb-gutter-lg">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-text">
            Kalender Operasional
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            {formatMonthId(monthValue)} · Aktivitas setoran, jadwal tutup buku payroll, dan tarif baru
          </p>
        </div>
        <div className="flex items-center gap-gutter-xs">
          <button
            type="button"
            onClick={() => setMonthValue((m) => shiftMonth(m, -1))}
            aria-label="Bulan sebelumnya"
            className="w-10 h-10 rounded-full bg-surface text-text shadow-[0_4px_20px_rgba(15,23,42,0.05)] inline-flex items-center justify-center hover:bg-track cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setMonthValue(today.slice(0, 7))}
            className="px-gutter-md py-2 rounded-full bg-surface text-text shadow-[0_4px_20px_rgba(15,23,42,0.05)] font-label text-label-sm hover:bg-track cursor-pointer"
          >
            {formatMonthId(monthValue)}
          </button>
          <button
            type="button"
            onClick={() => setMonthValue((m) => shiftMonth(m, 1))}
            aria-label="Bulan berikutnya"
            className="w-10 h-10 rounded-full bg-surface text-text shadow-[0_4px_20px_rgba(15,23,42,0.05)] inline-flex items-center justify-center hover:bg-track cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {error ? (
        <div className="rounded-md bg-red-bg text-red-text px-gutter-md py-gutter-sm font-label text-label-sm flex flex-wrap items-center justify-between gap-gutter-sm">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void load(monthValue)}
            className="px-gutter-md py-1 rounded-full bg-navy text-light-on-primary font-label text-label-sm cursor-pointer"
          >
            Coba Lagi
          </button>
        </div>
      ) : null}

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        {/* Grid kalender (8 kolom) */}
        <Card className="lg:col-span-8 flex flex-col gap-gutter-md">
          <div className="grid grid-cols-7 gap-gutter-sm text-center font-label text-label-sm text-light-on-surface-variant">
            {DAYS.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-gutter-sm text-center">
            {Array.from({ length: cells.leading }, (_, i) => (
              <div key={`empty-${i}`} className="h-16" aria-hidden="true" />
            ))}
            {cells.monthCells.map((cell) => (
              <div
                key={cell.iso}
                title={cell.title}
                className={`h-16 rounded-md p-2 text-left font-label text-label-sm ${
                  cell.highlighted ? "bg-navy text-light-on-primary" : "bg-bg/60"
                }`}
              >
                {cell.day}
                {cell.event ? (
                  <div
                    className={`mt-1 px-1.5 py-0.5 rounded-full truncate text-[11px] ${CHIP_CLASS[cell.event.tone]}`}
                  >
                    {cell.event.label}
                    {cell.extraCount > 0 ? ` +${cell.extraCount}` : ""}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </Card>

        {/* Agenda bulan ini (4 kolom) */}
        <Card className="lg:col-span-4 flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-lg text-text">Jadwal Bulan Ini</h2>
          {loading && !data ? (
            <div className="flex flex-col gap-gutter-md">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-10 rounded bg-track animate-pulse" />
              ))}
            </div>
          ) : agenda.length === 0 ? (
            <p className="font-body text-body-md text-light-on-surface-variant">
              Belum ada jadwal payroll atau tarif di bulan ini.
            </p>
          ) : (
            <div className="divide-y divide-track">
              {agenda.map((item) => (
                <div key={item.id} className="py-gutter-sm flex items-center justify-between gap-gutter-sm">
                  <div className="min-w-0">
                    <p className="font-label text-label-lg text-text truncate">{item.title}</p>
                    <p className="font-label text-label-sm text-light-on-surface-variant">
                      {formatDateLongId(item.date)}
                      {item.meta ? ` · ${item.meta}` : ""}
                    </p>
                  </div>
                  <Badge tone={item.tone} className="px-gutter-sm py-0.5 shrink-0">
                    {item.tag}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </section>
    </main>
  );
}
