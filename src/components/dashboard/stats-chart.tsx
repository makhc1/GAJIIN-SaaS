"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Card } from "@/components/ui/card";
import { STATS_CHART } from "@/lib/data";

type StatMode = "output" | "worker";

/** Kartu "Statistik" — bar chart tanpa grid, bisa ganti mode Output Job / Performa Pekerja. */
export function StatsChartCard() {
  const [mode, setMode] = useState<StatMode>("output");
  const items = STATS_CHART[mode];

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
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-1.5 rounded-full bg-track text-text font-label text-label-sm hover:bg-bg transition-colors duration-state-change cursor-pointer"
          >
            Mingguan
            <ChevronDown className="w-4 h-4 text-light-on-surface-variant" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Bar chart tanpa grid lines */}
      <div
        id="stats-chart"
        className="grid grid-cols-7 gap-gutter-sm sm:gap-gutter-md items-end h-[220px] pt-gutter-lg"
      >
        {items.map((item) => (
          <div key={item.day} className="flex flex-col items-center justify-end h-full gap-gutter-sm">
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
    </Card>
  );
}
