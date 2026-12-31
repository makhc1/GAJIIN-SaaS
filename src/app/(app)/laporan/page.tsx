import { Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { LAPORAN_RANKING, LAPORAN_TREND } from "@/lib/data";

/** Halaman Laporan Upah & Output — tren bulanan + peringkat pekerja. */
export default function LaporanPage() {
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
          className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-secondary text-light-on-primary shadow-[0_4px_14px_rgba(22,163,74,0.22)] font-label text-label-lg hover:bg-secondary/90 transition-colors duration-state-change cursor-pointer"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Ekspor CSV Laporan</span>
        </button>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        {/* Tren upah & output (7 kolom) */}
        <Card className="lg:col-span-7 flex flex-col justify-between gap-gutter-lg">
          <header className="flex items-center justify-between">
            <h2 className="font-title text-title-lg text-text">Tren Upah Bulanan (Juta Rp)</h2>
            <Badge tone="success">↑ 18% kuartal ini</Badge>
          </header>
          <div className="grid grid-cols-6 gap-gutter-md items-end h-[220px] pt-gutter-md">
            {LAPORAN_TREND.map((item) => (
              <div
                key={item.month}
                className="flex flex-col items-center justify-end h-full gap-gutter-xs"
              >
                <span
                  className={`font-label text-label-sm tabular-nums ${
                    item.active ? "text-mint-text" : ""
                  }`}
                >
                  {item.value}
                </span>
                <div
                  className={`w-full max-w-[48px] rounded-t-bar ${item.active ? "bg-navy" : "bg-primary-tint"}`}
                  style={{ height: `${item.height}%` }}
                />
                <span
                  className={`font-label text-label-sm ${
                    item.active ? "text-navy" : "text-light-on-surface-variant"
                  }`}
                >
                  {item.month}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Peringkat pekerja (5 kolom) */}
        <Card className="lg:col-span-5 flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-lg text-text">Peringkat Output Pekerja</h2>
          <div className="divide-y divide-track">
            {LAPORAN_RANKING.map((r) => (
              <div key={r.rank} className="h-14 flex items-center justify-between">
                <div>
                  <p className="font-label text-label-lg text-text">
                    {r.rank}. {r.name}
                  </p>
                  <p className="font-label text-label-sm text-light-on-surface-variant">{r.meta}</p>
                </div>
                <span className="font-label text-label-lg text-navy tabular-nums">{r.amount}</span>
              </div>
            ))}
          </div>
        </Card>
      </section>
    </main>
  );
}
