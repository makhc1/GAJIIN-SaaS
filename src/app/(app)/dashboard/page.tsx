"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  Download,
  Ellipsis,
  LayoutGrid,
  ShieldAlert,
  SlidersHorizontal,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { WorkersGauge } from "@/components/dashboard/workers-gauge";
import {
  JobSelesaiCard,
  EMPTY_JOB_RANGES,
  type JobRangeData,
  type JobRangeKey,
} from "@/components/dashboard/job-selesai-card";
import { StatsChartCard } from "@/components/dashboard/stats-chart";
import { RegionMapCard, type SectorStat } from "@/components/dashboard/region-map";
import { apiFetch } from "@/lib/client-api";
import { deltaLabel, downloadCsv, formatNumber, rupiah } from "@/lib/format";

interface DashboardSummary {
  period: { start_date: string; end_date: string; label: string };
  timeframe: "weekly" | "monthly";
  total_upah: number;
  total_upah_delta_pct: number;
  sudah_dibayar: number;
  sudah_dibayar_delta_pct: number;
  pekerja_aktif: number;
  pekerja_baru: number;
  job_ranges: Record<JobRangeKey, JobRangeData>;
  sectors?: SectorStat[];
}

interface JobApiRow {
  id: string;
  date_label: string;
  job_name: string;
  sector: string;
  worker_name: string;
  submitted_qty: number;
  accepted_qty: number;
  unit: string;
  applied_rate: number;
  total_wage: number;
  status: string;
}

interface JobsResponse {
  data: JobApiRow[];
  pagination: { total_items: number; total_pages: number };
}

export default function DashboardPage() {
  const [timeframe, setTimeframe] = useState<"weekly" | "monthly">("weekly");
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [recentJobs, setRecentJobs] = useState<JobApiRow[]>([]);
  const [pendingHitl, setPendingHitl] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (tf: "weekly" | "monthly" = timeframe) => {
    setLoading(true);
    setError(null);
    try {
      const [summaryRes, jobsRes, hitlRes] = await Promise.all([
        apiFetch<DashboardSummary>(`/api/dashboard/summary?timeframe=${tf}`),
        apiFetch<JobsResponse>("/api/jobs?page=1&limit=10&status=all"),
        apiFetch<{ data: unknown[] }>("/api/ai/proposals?status=PENDING_APPROVAL&limit=50"),
      ]);
      setSummary(summaryRes);
      setRecentJobs((jobsRes.data ?? []).slice(0, 5));
      setPendingHitl(hitlRes.data?.length ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat ringkasan dashboard.");
    } finally {
      setLoading(false);
    }
  }, [timeframe]);

  useEffect(() => {
    void load(timeframe);
    const handler = () => void load(timeframe);
    window.addEventListener("gajiin:hitl-updated", handler);
    return () => window.removeEventListener("gajiin:hitl-updated", handler);
  }, [load, timeframe]);

  const handleExport = () => {
    if (!summary) return;
    const rows: Array<Array<string | number>> = [
      ["Ringkasan Dashboard Gajiin", summary.period.label],
      ["Periode", summary.timeframe === "weekly" ? "Mingguan" : "Bulanan"],
      ["Total Upah", summary.total_upah],
      ["Sudah Dibayar", summary.sudah_dibayar],
      ["Pekerja Aktif", summary.pekerja_aktif],
      [],
      ["Job Terbaru", "Bidang", "Pekerja", "Jumlah Diterima", "Satuan", "Upah", "Status"],
      ...recentJobs.map((row) => [
        row.job_name,
        row.sector,
        row.worker_name,
        row.accepted_qty > 0 ? row.accepted_qty : row.submitted_qty,
        row.unit,
        row.total_wage > 0 ? row.total_wage : row.submitted_qty * row.applied_rate,
        row.status,
      ]),
    ];
    downloadCsv(`ringkasan-dashboard-${summary.period.start_date}.csv`, rows);
  };

  const totalUpahDelta = summary?.total_upah_delta_pct ?? 0;
  const sudahDibayarDelta = summary?.sudah_dibayar_delta_pct ?? 0;

  return (
    <main className="flex flex-col gap-gutter-lg pt-gutter-sm pb-gutter-lg">
      {/* Header halaman */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-text">
            Payroll Overview
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Ringkasan upah dan aktivitas kerja
            {summary ? ` · ${summary.period.label}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => setTimeframe((prev) => (prev === "weekly" ? "monthly" : "weekly"))}
            className="inline-flex items-center gap-gutter-sm pl-gutter-md pr-gutter-sm py-gutter-xs rounded-full bg-surface text-text shadow-[0_4px_20px_rgba(15,23,42,0.05)] hover:bg-track transition-colors duration-state-change cursor-pointer"
          >
            <LayoutGrid className="w-4 h-4 text-light-on-surface-variant" aria-hidden="true" />
            <span className="font-label text-label-lg">
              {timeframe === "weekly" ? "Mingguan" : "Bulanan"}
            </span>
            <span className="w-7 h-7 rounded-full bg-bg inline-flex items-center justify-center">
              <ChevronDown className="w-4 h-4 text-text" aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            disabled={loading || !summary}
            onClick={handleExport}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-secondary text-light-on-primary shadow-[0_4px_14px_rgba(22,163,74,0.22)] hover:bg-secondary/90 transition-colors duration-state-change cursor-pointer disabled:opacity-60"
          >
            <Download className="w-4 h-4 text-light-on-primary" aria-hidden="true" />
            <span className="font-label text-label-lg">Export CSV</span>
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => void load(timeframe)}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-navy text-light-on-primary shadow-[0_4px_14px_rgba(37,99,235,0.25)] hover:bg-navy-light transition-colors duration-state-change cursor-pointer disabled:opacity-60"
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            <span className="font-label text-label-lg">{loading ? "Memuat..." : "Muat Ulang"}</span>
          </button>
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

      {pendingHitl > 0 ? (
        <Link
          href="/hitl"
          className="rounded-card bg-warning-bg text-warning-text px-gutter-lg py-gutter-md shadow-[0_4px_20px_rgba(15,23,42,0.05)] flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm hover:opacity-95 transition-opacity"
        >
          <div className="flex items-start sm:items-center gap-gutter-sm">
            <span className="w-9 h-9 rounded-full bg-surface text-warning-text inline-flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-label text-label-lg text-text">
                {pendingHitl} Proposal AI Menunggu Persetujuan Manusia (HITL)
              </p>
              <p className="font-label text-label-sm text-light-on-surface-variant">
                AI tidak menulis langsung ke payroll sebelum disetujui, diubah, atau ditolak manusia.
              </p>
            </div>
          </div>
          <span className="self-start sm:self-center inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-navy text-light-on-primary font-label text-label-sm shrink-0">
            <span>Tinjau Sekarang</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
        </Link>
      ) : null}

      {/* Baris 1: tiga kolom setinggi kartu (~360px di desktop) */}
      <section
        aria-label="Ringkasan metrik utama"
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-lg items-stretch"
      >
        {/* Kolom kiri: Kartu Total upah + Sudah dibayar */}
        <div className="flex flex-col gap-gutter-lg md:col-span-2 xl:col-span-1">
          <Card variant="navy" className="min-h-[180px] flex flex-col justify-between gap-gutter-md">
            <header className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-lg text-light-on-primary">Total upah periode ini</h2>
              <button
                type="button"
                aria-label="Opsi kartu total upah"
                className="w-8 h-8 rounded-full inline-flex items-center justify-center text-light-on-primary/80 hover:bg-surface/10 transition-colors duration-state-change cursor-pointer"
              >
                <Ellipsis className="w-5 h-5" aria-hidden="true" />
              </button>
            </header>
            <div className="flex flex-wrap items-baseline gap-gutter-sm">
              <span className="font-display text-display-md-mobile md:text-display-md text-light-on-primary tabular-nums">
                {summary ? rupiah(summary.total_upah) : "—"}
              </span>
              <Badge tone={totalUpahDelta < 0 ? "danger" : "success"}>
                {deltaLabel(totalUpahDelta)}
              </Badge>
              <span className="font-label text-label-sm text-light-on-primary/75">vs periode lalu</span>
            </div>
          </Card>

          <Card className="min-h-[156px] flex flex-col justify-between gap-gutter-md">
            <header className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-lg text-text">Sudah dibayar</h2>
              <button
                type="button"
                aria-label="Opsi kartu sudah dibayar"
                className="w-8 h-8 rounded-full inline-flex items-center justify-center text-light-on-surface-variant hover:bg-track transition-colors duration-state-change cursor-pointer"
              >
                <Ellipsis className="w-5 h-5" aria-hidden="true" />
              </button>
            </header>
            <div className="flex flex-wrap items-baseline gap-gutter-sm">
              <span className="font-display text-display-md-mobile md:text-display-md text-text tabular-nums">
                {summary ? rupiah(summary.sudah_dibayar) : "—"}
              </span>
              <Badge tone={sudahDibayarDelta < 0 ? "danger" : "success"}>
                {deltaLabel(sudahDibayarDelta)}
              </Badge>
              <span className="font-label text-label-sm text-light-on-surface-variant">vs periode lalu</span>
            </div>
          </Card>
        </div>

        {/* Kolom tengah — Job selesai */}
        <JobSelesaiCard ranges={summary?.job_ranges ?? EMPTY_JOB_RANGES} />

        {/* Kolom kanan — Pekerja aktif */}
        <Card className="min-h-[360px] flex flex-col justify-between gap-gutter-md">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-lg text-text">Pekerja aktif</h2>
            <button
              type="button"
              aria-label="Opsi kartu pekerja aktif"
              className="w-8 h-8 rounded-full inline-flex items-center justify-center text-light-on-surface-variant hover:bg-track transition-colors duration-state-change cursor-pointer"
            >
              <Ellipsis className="w-5 h-5" aria-hidden="true" />
            </button>
          </header>

          <WorkersGauge value={summary?.pekerja_aktif ?? 0} />

          <footer className="flex items-center justify-center">
            <div className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-full bg-track">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Pekerja aktif kamu bertambah
              </span>
              <Badge tone="success" className="px-gutter-sm py-0.5">
                +{formatNumber(summary?.pekerja_baru ?? 0)}
              </Badge>
            </div>
          </footer>
        </Card>
      </section>

      {/* Baris 2: Statistik (~58%) + Job per wilayah (~42%) */}
      <section aria-label="Statistik dan sebaran wilayah" className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <StatsChartCard />
        <RegionMapCard sectors={summary?.sectors ?? []} />
      </section>

      {/* Baris 3: Tabel Job Terbaru */}
      <section
        aria-label="Daftar job terbaru"
        className="bg-surface rounded-card p-card-pad shadow-[0_4px_20px_rgba(15,23,42,0.05)] flex flex-col gap-gutter-md"
      >
        <header className="flex items-center justify-between gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-title text-title-lg text-text">Job terbaru</h2>
            <p className="font-label text-label-sm text-light-on-surface-variant">
              Alur status: Draft → Dikirim → Diverifikasi → Masuk payroll → Dibayar
            </p>
          </div>
          <Link
            href="/job"
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-track text-navy font-label text-label-sm hover:bg-bg transition-colors duration-state-change"
          >
            <span className="font-label text-label-sm">Lihat semua job</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-track text-light-on-surface-variant">
                <th scope="col" className="py-gutter-sm pr-gutter-md font-label text-label-sm">Job</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Usaha</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Pekerja</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Diterima</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Upah</th>
                <th scope="col" className="py-gutter-sm pl-gutter-md font-label text-label-sm">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-track">
              {loading && recentJobs.length === 0 ? (
                Array.from({ length: 4 }, (_, i) => (
                  <tr key={i} className="h-14">
                    <td colSpan={6} className="py-gutter-md">
                      <div className="h-5 rounded bg-track animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : recentJobs.length === 0 ? (
                <tr className="h-14">
                  <td colSpan={6} className="py-gutter-md text-center font-body text-body-md text-light-on-surface-variant">
                    Belum ada job tercatat.
                  </td>
                </tr>
              ) : (
                recentJobs.map((row) => (
                  <tr key={row.id} className="h-14 hover:bg-bg/60 transition-colors duration-state-change">
                    <td className="py-gutter-md pr-gutter-md font-label text-label-lg text-text">{row.job_name}</td>
                    <td className="py-gutter-md px-gutter-md font-body text-body-md text-light-on-surface-variant">
                      {row.sector}
                    </td>
                    <td className="py-gutter-md px-gutter-md font-body text-body-md text-text">{row.worker_name}</td>
                    <td className="py-gutter-md px-gutter-md font-body text-body-md text-text tabular-nums">
                      {row.accepted_qty > 0
                        ? `${formatNumber(row.accepted_qty)} ${row.unit}`
                        : `${formatNumber(row.submitted_qty)} ${row.unit}`}
                    </td>
                    <td className="py-gutter-md px-gutter-md font-label text-label-lg text-text tabular-nums">
                      {rupiah(row.total_wage > 0 ? row.total_wage : row.submitted_qty * row.applied_rate)}
                    </td>
                    <td className="py-gutter-md pl-gutter-md">
                      <Badge tone={statusTone(row.status)}>{row.status}</Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
