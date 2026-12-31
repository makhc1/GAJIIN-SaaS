import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  Download,
  Ellipsis,
  LayoutGrid,
  SlidersHorizontal,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { WorkersGauge } from "@/components/dashboard/workers-gauge";
import { JobSelesaiCard } from "@/components/dashboard/job-selesai-card";
import { StatsChartCard } from "@/components/dashboard/stats-chart";
import { RegionMapCard } from "@/components/dashboard/region-map";
import { DASHBOARD, RECENT_JOBS } from "@/lib/data";

export default function DashboardPage() {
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
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            className="inline-flex items-center gap-gutter-sm pl-gutter-md pr-gutter-sm py-gutter-xs rounded-full bg-surface text-text shadow-[0_4px_20px_rgba(15,23,42,0.05)] hover:bg-track transition-colors duration-state-change cursor-pointer"
          >
            <LayoutGrid className="w-4 h-4 text-light-on-surface-variant" aria-hidden="true" />
            <span className="font-label text-label-lg">Default View</span>
            <span className="w-7 h-7 rounded-full bg-bg inline-flex items-center justify-center">
              <ChevronDown className="w-4 h-4 text-text" aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-secondary text-light-on-primary shadow-[0_4px_14px_rgba(22,163,74,0.22)] hover:bg-secondary/90 transition-colors duration-state-change cursor-pointer"
          >
            <Download className="w-4 h-4 text-light-on-primary" aria-hidden="true" />
            <span className="font-label text-label-lg">Export</span>
          </button>

          <button
            type="button"
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-navy text-light-on-primary shadow-[0_4px_14px_rgba(37,99,235,0.25)] hover:bg-navy-light transition-colors duration-state-change cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            <span className="font-label text-label-lg">Filter</span>
          </button>
        </div>
      </section>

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
                {DASHBOARD.totalUpah}
              </span>
              <Badge tone="success">{DASHBOARD.totalUpahDelta}</Badge>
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
                {DASHBOARD.sudahDibayar}
              </span>
              <Badge tone="success">{DASHBOARD.sudahDibayarDelta}</Badge>
              <span className="font-label text-label-sm text-light-on-surface-variant">vs periode lalu</span>
            </div>
          </Card>
        </div>

        {/* Kolom tengah — Job selesai */}
        <JobSelesaiCard />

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

          <WorkersGauge value={DASHBOARD.pekerjaAktif} />

          <footer className="flex items-center justify-center">
            <div className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-full bg-track">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Pekerja aktif kamu bertambah
              </span>
              <Badge tone="success" className="px-gutter-sm py-0.5">
                {DASHBOARD.pekerjaAktifDelta}
              </Badge>
            </div>
          </footer>
        </Card>
      </section>

      {/* Baris 2: Statistik (~58%) + Job per wilayah (~42%) */}
      <section aria-label="Statistik dan sebaran wilayah" className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
        <StatsChartCard />
        <RegionMapCard />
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
              {RECENT_JOBS.map((row) => (
                <tr key={row.job} className="h-14 hover:bg-bg/60 transition-colors duration-state-change">
                  <td className="py-gutter-md pr-gutter-md font-label text-label-lg text-text">{row.job}</td>
                  <td className="py-gutter-md px-gutter-md font-body text-body-md text-light-on-surface-variant">
                    {row.business}
                  </td>
                  <td className="py-gutter-md px-gutter-md font-body text-body-md text-text">{row.worker}</td>
                  <td className="py-gutter-md px-gutter-md font-body text-body-md text-text tabular-nums">
                    {row.received}
                  </td>
                  <td className="py-gutter-md px-gutter-md font-label text-label-lg text-text tabular-nums">
                    {row.wage}
                  </td>
                  <td className="py-gutter-md pl-gutter-md">
                    <Badge tone={statusTone(row.status)}>{row.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
