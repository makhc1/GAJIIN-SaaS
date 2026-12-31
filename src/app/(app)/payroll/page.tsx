import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PAYROLL_PERIODS, PAYROLL_ROWS } from "@/lib/data";

/** Halaman Payroll Periode — kartu periode + rincian per pekerja. */
export default function PayrollPage() {
  return (
    <main className="flex flex-col gap-gutter-lg pt-gutter-sm pb-gutter-lg">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-text">
            Payroll Periode
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Tutup periode, sesuaikan bonus atau cicilan kasbon, lalu setujui dan bayar
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            className="px-gutter-lg py-gutter-sm rounded-full bg-secondary text-light-on-primary shadow-[0_4px_14px_rgba(22,163,74,0.22)] font-label text-label-lg hover:bg-secondary/90 transition-colors duration-state-change cursor-pointer"
          >
            Ekspor Daftar Transfer
          </button>
          <button
            type="button"
            className="px-gutter-lg py-gutter-sm rounded-full bg-navy text-light-on-primary shadow-[0_4px_14px_rgba(37,99,235,0.22)] font-label text-label-lg cursor-pointer"
          >
            Setujui &amp; Bayar Semua
          </button>
        </div>
      </section>

      {/* Daftar periode */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
        {PAYROLL_PERIODS.map((p) => (
          <Card key={p.label} variant={p.navy ? "navy" : "elevated"} className="flex flex-col gap-gutter-xs">
            <div className="flex justify-between items-center">
              <span
                className={`font-label text-label-sm ${
                  p.navy ? "text-light-on-primary/80" : "text-light-on-surface-variant"
                }`}
              >
                {p.label}
              </span>
              <Badge tone="success" className="px-gutter-sm py-0.5">
                {p.status}
              </Badge>
            </div>
            <span
              className={`font-display text-display-md-mobile md:text-display-md tabular-nums ${
                p.navy ? "text-light-on-primary" : "text-text"
              }`}
            >
              {p.amount}
            </span>
            <span
              className={`font-label text-label-sm ${
                p.navy ? "text-light-on-primary/75" : "text-light-on-surface-variant"
              }`}
            >
              {p.meta}
            </span>
          </Card>
        ))}
      </section>

      {/* Detail per pekerja */}
      <Card className="flex flex-col gap-gutter-md">
        <header className="flex items-center justify-between">
          <h2 className="font-title text-title-lg text-text">
            Rincian Per Pekerja — Periode 15–21 Des 2026
          </h2>
          <Link
            href="/slip-gaji"
            className="px-gutter-md py-gutter-xs rounded-full bg-track text-navy font-label text-label-sm"
          >
            Lihat Slip Gaji
          </Link>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-track text-light-on-surface-variant">
                <th scope="col" className="py-gutter-sm pr-gutter-md font-label text-label-sm">Pekerja</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Upah Job</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Bonus</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Potongan</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Cicilan Kasbon</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Upah Bersih</th>
                <th scope="col" className="py-gutter-sm pl-gutter-md font-label text-label-sm text-right">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-track">
              {PAYROLL_ROWS.map((row) => (
                <tr key={row.worker} className="h-14">
                  <td className="pr-gutter-md font-label text-label-lg text-text">{row.worker}</td>
                  <td className="px-gutter-md font-body text-body-md tabular-nums">{row.upah}</td>
                  <td
                    className={`px-gutter-md font-body text-body-md tabular-nums ${
                      row.bonusPositive ? "text-mint-text" : "text-light-on-surface-variant"
                    }`}
                  >
                    {row.bonus}
                  </td>
                  <td
                    className={`px-gutter-md font-body text-body-md tabular-nums ${
                      row.potonganNegative ? "text-red-text" : "text-light-on-surface-variant"
                    }`}
                  >
                    {row.potongan}
                  </td>
                  <td
                    className={`px-gutter-md font-body text-body-md tabular-nums ${
                      row.kasbonNegative ? "text-red-text" : "text-light-on-surface-variant"
                    }`}
                  >
                    {row.kasbon}
                  </td>
                  <td className="px-gutter-md font-label text-label-lg text-text tabular-nums">{row.net}</td>
                  <td className="pl-gutter-md text-right">
                    {row.paid ? (
                      <Badge tone="success">Dibayar</Badge>
                    ) : (
                      <button
                        type="button"
                        className="px-gutter-md py-1 rounded-full bg-navy text-light-on-primary font-label text-label-sm cursor-pointer"
                      >
                        Bayar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </main>
  );
}
