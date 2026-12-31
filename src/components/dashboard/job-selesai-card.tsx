"use client";

import { useState } from "react";
import { Ellipsis } from "lucide-react";
import { Card } from "@/components/ui/card";
import { formatNumber } from "@/lib/format";

export type JobRangeKey = "24h" | "3d" | "week" | "month";

export interface JobRangeData {
  count: number;
  badge: string;
  pct: number;
  today: string;
}

const RANGE_OPTIONS: { key: JobRangeKey; label: string }[] = [
  { key: "24h", label: "24 jam" },
  { key: "3d", label: "3 hari" },
  { key: "week", label: "Seminggu" },
  { key: "month", label: "Bulan" },
];

export const EMPTY_JOB_RANGES: Record<JobRangeKey, JobRangeData> = {
  "24h": { count: 0, badge: "+0%", pct: 0, today: "+0 hari ini" },
  "3d": { count: 0, badge: "+0%", pct: 0, today: "+0 hari ini" },
  week: { count: 0, badge: "+0%", pct: 0, today: "+0 hari ini" },
  month: { count: 0, badge: "+0%", pct: 0, today: "+0 hari ini" },
};

/** Kartu "Job selesai" — segmented control rentang waktu + progress bergaris. */
export function JobSelesaiCard({
  ranges = EMPTY_JOB_RANGES,
}: {
  ranges?: Record<JobRangeKey, JobRangeData>;
}) {
  const [range, setRange] = useState<JobRangeKey>("week");
  const data = ranges[range] ?? EMPTY_JOB_RANGES[range];
  const negative = data.badge.trim().startsWith("-");

  return (
    <Card className="min-h-[360px] flex flex-col justify-between gap-gutter-md">
      <header className="flex items-center justify-between gap-gutter-sm">
        <h2 className="font-title text-title-lg text-text">Job selesai</h2>
        <button
          type="button"
          aria-label="Opsi kartu job selesai"
          className="w-8 h-8 rounded-full inline-flex items-center justify-center text-light-on-surface-variant hover:bg-track transition-colors duration-state-change cursor-pointer"
        >
          <Ellipsis className="w-5 h-5" aria-hidden="true" />
        </button>
      </header>

      <div className="flex flex-col gap-gutter-lg">
        {/* Segmented control */}
        <div
          role="tablist"
          aria-label="Rentang waktu job selesai"
          className="inline-flex items-center justify-between p-1 rounded-full bg-track w-full"
        >
          {RANGE_OPTIONS.map((option) => {
            const active = option.key === range;
            return (
              <button
                key={option.key}
                role="tab"
                type="button"
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                onClick={() => setRange(option.key)}
                className={`flex-1 py-1.5 px-gutter-sm rounded-full font-label text-label-sm transition-colors duration-state-change cursor-pointer ${
                  active
                    ? "bg-navy text-light-on-primary shadow-[0_2px_8px_rgba(37,99,235,0.2)]"
                    : "text-light-on-surface-variant hover:text-text"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {/* Metrik & badge */}
        <div className="flex items-center justify-between gap-gutter-sm">
          <span className="font-display text-display-md-mobile md:text-display-md text-text tabular-nums">
            {formatNumber(data.count)}
          </span>
          <span
            className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm tabular-nums ${
              negative ? "bg-red-bg text-red-text" : "bg-mint-bg text-mint-text"
            }`}
          >
            {data.badge}
          </span>
        </div>

        {/* Progress bar bergaris */}
        <div className="w-full h-14 rounded-bar bg-track overflow-hidden p-1">
          <div
            className="h-full rounded-sm striped-progress transition-all duration-surface-enter"
            style={{ width: `${Math.min(100, Math.max(0, data.pct))}%` }}
            role="progressbar"
            aria-valuenow={data.pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Target job selesai"
          />
        </div>
      </div>

      <footer className="flex items-center justify-between gap-gutter-sm">
        <span className="font-label text-label-sm text-light-on-surface-variant">
          Target {data.pct}% tercapai
        </span>
        <span className="font-label text-label-sm text-text tabular-nums">{data.today}</span>
      </footer>
    </Card>
  );
}
