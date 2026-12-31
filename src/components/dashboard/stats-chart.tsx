"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Card } from "@/components/ui/card";
import { apiFetch } from "@/lib/client-api";

type StatMode = "output" | "worker";
type Timeframe = "weekly" | "monthly";

interface StatSeriesItem {
  day_label: string;
  date_label: string;
  iso_date: string;
  value: number;
  delta_pct: number;
}

interface StatsResponse {
  period_label: string;
  timeframe: Timeframe;
  mode: StatMode;
  series: StatSeriesItem[];
}

interface BarItem {
  key: string;
  day: string;
  h: number;
  delta: string;
  up: boolean;
  active: boolean;
}

function toBars(series: StatSeriesItem[], timeframe: Timeframe): BarItem[] {
  if (series.length === 0) return [];

  const grouped: Array<{ label: string; value: number; deltaPct: number }> = [];

  if (timeframe === "weekly" || series.length <= 7) {
    for (const item of series) {
      grouped.push({
        label: timeframe === "weekly" ? item.day_label : item.date_label.split(" ")[0] ?? item.day_label,
        value: item.value,
        deltaPct: item.delta_pct,
      });
    }
  } else {
    const buckets: StatSeriesItem[][] = Array.from({ length: 7 }, () => []);
    series.forEach((item, index) => {
      const bucketIndex = Math.min(6, Math.floor((index * 7) / series.length));
      buckets[bucketIndex].push(item);
    });
    const aggregated = buckets
      .filter((bucket) => bucket.length > 0)
      .map((bucket) => ({
        label: bucket[0].iso_date.slice(8, 10),
        value: bucket.reduce((acc, item) => acc + item.value, 0),
      }));
    aggregated.forEach((item, index) => {
      const previous = index > 0 ? aggregated[index - 1].value : 0;
      let deltaPct: number;
      if (previous > 0) deltaPct = Math.round(((item.value - previous) / previous) * 100);
      else deltaPct = item.value > 0 ? 100 : 0;
      grouped.push({ ...item, deltaPct });
    });
  }

  const maxValue = Math.max(...grouped.map((g) => g.value), 0);

  return grouped.map((item, index) => ({
    key: `${item.label}-${index}`,
    day: item.label,
    h: maxValue > 0 ? Math.max(8, Math.round((item.value / maxValue) * 100)) : 4,
    delta: `${item.deltaPct >= 0 ? "+" : ""}${item.deltaPct}%`,
    up: item.deltaPct >= 0,
    active: maxValue > 0 && item.value === maxValue,
  }));
}

/** Kartu "Statistik" — bar chart tanpa grid, bisa ganti mode Output Job / Performa Pekerja. */
export function StatsChartCard() {
  const [mode, setMode] = useState<StatMode>("output");
  const [timeframe, setTimeframe] = useState<Timeframe>("weekly");
  const [series, setSeries] = useState<StatSeriesItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    apiFetch<StatsResponse>(`/api/dashboard/stats?timeframe=${timeframe}&mode=${mode}`)
      .then((res) => {
        if (!cancelled) setSeries(res.series ?? []);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setSeries([]);
          setError(err instanceof Error ? err.message : "Gagal memuat statistik.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [mode, timeframe, reloadKey]);

  const bars = useMemo(() => toBars(series, timeframe), [series, timeframe]);

  return (
    <Card className="lg:col-span-7 flex flex-col justify-between gap-gutter-lg">
      <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <h2 className="font-title text-title-lg text-text">Statistik</h2>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <div
            role="tablist"
            aria-label="Mode statistik"
            className="inline-flex items-center gap-gutter-xs p-1 rounded-full bg-track"
          >
            {(
              [
                { key: "output", label: "Output Job" },
                { key: "worker", label: "Performa Pekerja" },
              ] as { key: StatMode; label: string }[]
            ).map((m) => {
              const active = mode === m.key;
              return (
                <button
                  key={m.key}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setMode(m.key)}
                  className={`px-gutter-md py-1.5 rounded-full font-label text-label-sm transition-colors duration-state-change cursor-pointer ${
                    active ? "bg-navy text-light-on-primary" : "text-light-on-surface-variant hover:text-text"
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setTimeframe((prev) => (prev === "weekly" ? "monthly" : "weekly"))}
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-1.5 rounded-full bg-track text-text font-label text-label-sm hover:bg-bg transition-colors duration-state-change cursor-pointer"
          >
            {timeframe === "weekly" ? "Mingguan" : "Bulanan"}
            <ChevronDown className="w-4 h-4 text-light-on-surface-variant" aria-hidden="true" />
          </button>
        </div>
      </header>

      {loading ? (
        <div
          id="stats-chart"
          className="grid grid-cols-7 gap-gutter-sm sm:gap-gutter-md items-end h-[220px] pt-gutter-lg"
        >
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="flex flex-col items-center justify-end h-full gap-gutter-sm">
              <div className="h-5 w-10 rounded-full bg-track animate-pulse" />
              <div
                className="w-full max-w-[54px] rounded-t-bar bg-track animate-pulse"
                style={{ height: `${30 + ((i * 17) % 50)}%` }}
              />
              <div className="h-3 w-6 rounded bg-track" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center gap-gutter-sm h-[220px] text-center">
          <p className="font-body text-body-md text-red-text">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((v) => v + 1)}
            className="px-gutter-md py-1.5 rounded-full bg-navy text-light-on-primary font-label text-label-sm cursor-pointer"
          >
            Coba Lagi
          </button>
        </div>
      ) : (
        <div
          id="stats-chart"
          className="grid grid-cols-7 gap-gutter-sm sm:gap-gutter-md items-end h-[220px] pt-gutter-lg"
        >
          {bars.map((item) => (
            <div
              key={item.key}
              className="flex flex-col items-center justify-end h-full gap-gutter-sm"
              title={`${item.day}: ${item.delta}`}
            >
              <span
                className={`px-gutter-xs py-0.5 rounded-full font-label text-label-sm tabular-nums ${
                  item.up ? "bg-mint-bg text-mint-text" : "bg-red-bg text-red-text"
                }`}
              >
                {item.delta}
              </span>
              <div
                className={`w-full max-w-[54px] rounded-t-bar transition-all duration-surface-enter ${
                  item.active ? "bg-navy" : "striped-bar-tint"
                }`}
                style={{ height: `${item.h}%` }}
              />
              <span className="font-label text-label-sm text-light-on-surface-variant">{item.day}</span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
