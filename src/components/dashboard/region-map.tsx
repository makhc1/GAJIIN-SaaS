"use client";

import { useState } from "react";
import { MapPin } from "lucide-react";
import { Card } from "@/components/ui/card";
import { formatNumber, rupiah } from "@/lib/format";

export interface SectorStat {
  sector: string;
  jobs: number;
  total_wage: number;
}

const SECTOR_PINS: Array<{
  id: string;
  sector: string;
  label: string;
  cx: number;
  cy: number;
}> = [
  { id: "konveksi", sector: "Konveksi", label: "Konveksi", cx: 164, cy: 149 },
  { id: "agensi", sector: "Agensi konten", label: "Agensi konten", cx: 142, cy: 142 },
  { id: "kurir", sector: "Kurir lokal", label: "Kurir lokal", cx: 56, cy: 58 },
];

/**
 * Kartu "Job per bidang" — peta Indonesia bertekstur titik dengan marker
 * interaktif menampilkan jumlah job & total upah riil per bidang dari backend.
 */
export function RegionMapCard({ sectors = [] }: { sectors?: SectorStat[] }) {
  const [selectedSector, setSelectedSector] = useState<string>("Konveksi");

  const statsMap = new Map(sectors.map((s) => [s.sector, s]));
  const activePins = SECTOR_PINS.map((pin) => {
    const stat = statsMap.get(pin.sector);
    return {
      ...pin,
      jobs: stat?.jobs ?? 0,
      total_wage: stat?.total_wage ?? 0,
    };
  });

  const selected =
    activePins.find((p) => p.sector === selectedSector) ?? activePins[0];
  const activeSectorCount = activePins.filter((p) => p.jobs > 0).length;

  return (
    <Card className="lg:col-span-5 flex flex-col justify-between gap-gutter-md">
      <header className="flex items-center justify-between gap-gutter-sm">
        <h2 className="font-title text-title-lg text-text">Job per bidang</h2>
        <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-track text-navy font-label text-label-sm">
          <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
          {selected.label} · {formatNumber(selected.jobs)} job
        </span>
      </header>

      {/* Peta Indonesia bertekstur titik (SVG) */}
      <div className="relative w-full rounded-md bg-bg/60 p-gutter-md flex items-center justify-center overflow-hidden">
        <svg viewBox="0 0 520 210" className="w-full h-auto" role="img" aria-label="Peta sebaran job per bidang">
          <defs>
            <pattern id="indo-dots" x="0" y="0" width="7" height="7" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.45" fill="#93C5FD" />
            </pattern>
          </defs>

          <g fill="url(#indo-dots)">
            <path d="M22,38 Q48,25 76,55 Q102,88 118,118 Q104,132 82,115 Q52,90 22,55 Z" />
            <path d="M122,138 Q170,132 228,142 Q240,154 222,160 Q168,158 120,150 Z" />
            <path d="M242,148 Q272,145 312,150 Q314,160 288,162 Q256,162 240,156 Z" />
            <path d="M174,48 Q216,32 252,54 Q266,88 242,114 Q202,118 174,94 Z" />
            <path d="M286,52 Q314,42 336,64 Q326,88 338,108 Q314,122 298,102 Q292,80 286,52 Z" />
            <path d="M366,68 Q386,62 396,82 Q386,102 368,94 Z" />
            <path d="M408,76 Q456,64 502,94 Q504,132 470,136 Q432,126 408,104 Z" />
          </g>

          <g>
            {activePins.map((r) =>
              r.sector === selected.sector ? (
                <g
                  key={r.id}
                  className="map-dot cursor-pointer"
                  onClick={() => setSelectedSector(r.sector)}
                  transform={`translate(${r.cx}, ${r.cy})`}
                >
                  <circle r="13" fill="#FFFFFF" filter="drop-shadow(0 4px 8px rgba(37,99,235,0.22))" />
                  <circle r="8" fill="#2563EB" />
                  <circle r="3" fill="#93C5FD" />
                </g>
              ) : (
                <circle
                  key={r.id}
                  className="map-dot cursor-pointer"
                  onClick={() => setSelectedSector(r.sector)}
                  cx={r.cx}
                  cy={r.cy}
                  r={6}
                  fill="#2563EB"
                  stroke="#FFFFFF"
                  strokeWidth={2.5}
                />
              ),
            )}
          </g>
        </svg>
      </div>

      {/* Pill pemilih bidang */}
      <div className="flex flex-wrap gap-gutter-xs">
        {activePins.map((pin) => {
          const active = pin.sector === selected.sector;
          return (
            <button
              key={pin.id}
              type="button"
              onClick={() => setSelectedSector(pin.sector)}
              className={`px-gutter-sm py-1 rounded-full font-label text-label-sm cursor-pointer transition-colors ${
                active
                  ? "bg-navy text-light-on-primary"
                  : "bg-track text-light-on-surface-variant hover:text-text"
              }`}
            >
              {pin.label} ({formatNumber(pin.jobs)})
            </button>
          );
        })}
      </div>

      <footer className="flex items-center justify-between gap-gutter-sm">
        <span className="font-label text-label-sm text-light-on-surface-variant">
          Total upah: <span className="text-text tabular-nums">{rupiah(selected.total_wage)}</span>
        </span>
        <span className="font-label text-label-sm text-text tabular-nums">
          {activeSectorCount} bidang aktif
        </span>
      </footer>
    </Card>
  );
}
