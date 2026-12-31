"use client";

import { useCallback, useEffect, useState } from "react";
import { Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { apiFetch } from "@/lib/client-api";
import { downloadCsv, formatNumber, rupiah } from "@/lib/format";

interface TrendMonth {
  key: string;
  month_label: string;
  label: string;
  total_wage: number;
  total_output: number;
}

interface TrendResponse {
  period_label: string;
  months: TrendMonth[];
}

interface LeaderRow {
  rank: number;
  worker_id: string;
  worker_name: string;
  sector: string;
  total_output: number;
  unit: string;
  qc_pass_rate: number | null;
  total_wage: number;
}

interface LeaderboardResponse {
  criteria_label: string;
  sector: string;
  leaderboard: LeaderRow[];
}

type SectorFilter = "all" | "Konveksi" | "Agensi konten" | "Kurir lokal";
type SortBy = "total_output" | "total_wage" | "qc_pass_rate";

const SECTOR_OPTIONS: Array<{ key: SectorFilter; label: string }> = [
  { key: "all", label: "Semua Bidang" },
  { key: "Konveksi", label: "Konveksi" },
  { key: "Agensi konten", label: "Agensi konten" },
  { key: "Kurir lokal", label: "Kurir lokal" },
];

const SORT_OPTIONS: Array<{ key: SortBy; label: string }> = [
  { key: "total_output", label: "Total Output" },
  { key: "total_wage", label: "Total Upah" },
  { key: "qc_pass_rate", label: "Lolos QC" },
];

function formatJuta(value: number): string {
  if (value <= 0) return "0";
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })}jt`;
  }
  return `${Math.round(value / 1000)}rb`;
}

/** Halaman Laporan Upah & Output — tren bulanan + peringkat pekerja dinamis. */
export default function LaporanPage() {
  const [months, setMonths] = useState<3 | 6 | 12>(6);
  const [sector, setSector] = useState<SectorFilter>("all");
  const [sortBy, setSortBy] = useState<SortBy>("total_output");

  const [trend, setTrend] = useState<TrendMonth[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderRow[]>([]);
  const [criteria, setCriteria] = useState("Total Output");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [trendRes, leaderRes] = await Promise.all([
        apiFetch<TrendResponse>(`/api/reports/trend?months=${months}`),
        apiFetch<LeaderboardResponse>(
          `/api/reports/leaderboard?sector=${encodeURIComponent(sector)}&sort_by=${sortBy}`,
        ),
      ]);
      setTrend(trendRes.months ?? []);
      setLeaderboard(leaderRes.leaderboard ?? []);
      setCriteria(leaderRes.criteria_label);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat laporan.");
    } finally {
      setLoading(false);
    }
  }, [months, sector, sortBy]);

  useEffect(() => {
    void load();
  }, [load]);

  const maxWage = Math.max(...trend.map((m) => m.total_wage), 0);

  let growthPct = 0;
  if (trend.length >= 2) {
    const half = Math.floor(trend.length / 2);
    const previous = trend.slice(0, half).reduce((acc, m) => acc + m.total_wage, 0);
    const current = trend.slice(trend.length - half).reduce((acc, m) => acc + m.total_wage, 0);
    growthPct =
      previous > 0 ? Math.round(((current - previous) / previous) * 100) : current > 0 ? 100 : 0;
  }
  const growthLabel = `${growthPct >= 0 ? "↑" : "↓"} ${Math.abs(growthPct)}% ${
    trend.length >= 6 ? "paruh terakhir" : "periode ini"
  }`;

  const exportCsv = () => {
    const rows: Array<Array<string | number>> = [
      ["Peringkat", "Pekerja", "Bidang", "Total Output", "Satuan", "Lolos QC (%)", "Total Upah"],
      ...leaderboard.map((row) => [
        row.rank,
        row.worker_name,
        row.sector,
        row.total_output,
        row.unit,
        row.qc_pass_rate ?? 0,
        row.total_wage,
      ]),
    ];
    downloadCsv(`laporan-peringkat-${criteria.toLowerCase().replace(/\s+/g, "-")}.csv`, rows);
  };

  return (
    <main className="flex flex-col gap-gutter-lg pt-gutter-sm pb-gutter-lg">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-text">
            Laporan Upah &amp; Output
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Perbandingan pengeluaran upah, output pekerjaan, dan peringkat pekerja terbaik
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          disabled={leaderboard.length === 0}
          className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-secondary text-light-on-primary shadow-[0_4px_14px_rgba(22,163,74,0.22)] font-label text-label-lg hover:bg-secondary/90 transition-colors duration-state-change cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Ekspor CSV Laporan</span>
        </button>
      </section>

      {/* Filter dinamis */}
      <section className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div
          role="tablist"
          aria-label="Filter bidang laporan"
          className="inline-flex flex-wrap items-center gap-gutter-xs p-1 rounded-full bg-surface shadow-[0_4px_20px_rgba(15,23,42,0.05)]"
        >
          {SECTOR_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              role="tab"
              aria-selected={sector === opt.key}
              onClick={() => setSector(opt.key)}
              className={`px-gutter-md py-1.5 rounded-full font-label text-label-sm cursor-pointer ${
                sector === opt.key
                  ? "bg-navy text-light-on-primary"
                  : "text-light-on-surface-variant hover:text-text"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <div className="inline-flex items-center gap-gutter-xs p-1 rounded-full bg-track">
            {SORT_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setSortBy(opt.key)}
                className={`px-gutter-sm py-1 rounded-full font-label text-label-sm cursor-pointer ${
                  sortBy === opt.key ? "bg-surface text-navy" : "text-light-on-surface-variant"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-gutter-xs p-1 rounded-full bg-track">
            {([3, 6, 12] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMonths(m)}
                className={`px-gutter-sm py-1 rounded-full font-label text-label-sm cursor-pointer ${
                  months === m ? "bg-surface text-navy" : "text-light-on-surface-variant"
                }`}
              >
                {m} bln
              </button>
            ))}
          </div>
        </div>
      </section>

      {error ? (
        <div className="rounded-md bg-red-bg text-red-text px-gutter-md py-gutter-sm font-label text-label-sm flex flex-wrap items-center justify-between gap-gutter-sm">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void load()}
            className="px-gutter-md py-1 rounded-full bg-navy text-light-on-primary font-label text-label-sm cursor-pointer"
          >
            Coba Lagi
          </button>
        </div>
      ) : null}

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        {/* Tren upah & output (7 kolom) */}
        <Card className="lg:col-span-7 flex flex-col justify-between gap-gutter-lg">
          <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-lg text-text">
              Tren Upah {months} Bulan (Juta Rp)
            </h2>
            <Badge tone={growthPct >= 0 ? "success" : "danger"}>{growthLabel}</Badge>
          </header>

          {loading && trend.length === 0 ? (
            <div
              className="grid gap-gutter-md items-end h-[220px] pt-gutter-md"
              style={{ gridTemplateColumns: `repeat(${months}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: months }, (_, i) => (
                <div key={i} className="flex flex-col items-center justify-end h-full gap-gutter-xs">
                  <div className="h-4 w-10 rounded bg-track animate-pulse" />
                  <div
                    className="w-full max-w-[48px] rounded-t-bar bg-track animate-pulse"
                    style={{ height: `${35 + ((i * 13) % 50)}%` }}
                  />
                  <div className="h-3 w-8 rounded bg-track" />
                </div>
              ))}
            </div>
          ) : trend.length === 0 ? (
            <div className="flex items-center justify-center h-[220px] font-body text-body-md text-light-on-surface-variant">
              Belum ada data tren upah.
            </div>
          ) : (
            <div
              className="grid gap-gutter-sm items-end h-[220px] pt-gutter-md"
              style={{ gridTemplateColumns: `repeat(${trend.length}, minmax(0, 1fr))` }}
            >
              {trend.map((item, index) => {
                const active = index === trend.length - 1;
                const height =
                  maxWage > 0 ? Math.max(6, Math.round((item.total_wage / maxWage) * 92)) : 0;
                return (
                  <div
                    key={item.key}
                    className="flex flex-col items-center justify-end h-full gap-gutter-xs"
                    title={`${item.label}: ${rupiah(item.total_wage)} · ${formatNumber(item.total_output)} output`}
                  >
                    <span
                      className={`font-label text-label-sm tabular-nums ${active ? "text-mint-text" : ""}`}
                    >
                      {formatJuta(item.total_wage)}
                    </span>
                    <div
                      className={`w-full max-w-[48px] rounded-t-bar transition-all duration-surface-enter ${
                        active ? "bg-navy" : "bg-primary-tint"
                      }`}
                      style={{ height: `${height}%` }}
                    />
                    <span
                      className={`font-label text-label-sm ${
                        active ? "text-navy" : "text-light-on-surface-variant"
                      }`}
                    >
                      {item.month_label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        {/* Peringkat pekerja (5 kolom) */}
        <Card className="lg:col-span-5 flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-lg text-text">Peringkat Pekerja</h2>
            <span className="font-label text-label-sm text-light-on-surface-variant">{criteria}</span>
          </div>

          {loading && leaderboard.length === 0 ? (
            <div className="flex flex-col gap-gutter-md">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-12 rounded bg-track animate-pulse" />
              ))}
            </div>
          ) : leaderboard.length === 0 ? (
            <p className="font-body text-body-md text-light-on-surface-variant">
              Belum ada data peringkat pekerja untuk filter ini.
            </p>
          ) : (
            <div className="divide-y divide-track">
              {leaderboard.map((r) => (
                <div key={r.worker_id} className="min-h-14 py-gutter-xs flex items-center justify-between gap-gutter-sm">
                  <div className="min-w-0">
                    <p className="font-label text-label-lg text-text truncate">
                      {r.rank}. {r.worker_name}
                    </p>
                    <p className="font-label text-label-sm text-light-on-surface-variant truncate">
                      {r.sector} · {formatNumber(r.total_output)} {r.unit} · {r.qc_pass_rate ?? 0}% lolos QC
                    </p>
                  </div>
                  <span className="font-label text-label-lg text-navy tabular-nums shrink-0">
                    {rupiah(r.total_wage)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </section>
    </main>
  );
}
