"use client";

import { useState } from "react";
import { FileText, Share2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { SLIP, SLIP_FEEDBACK, SLIP_ROWS } from "@/lib/data";

/** Halaman Slip Gaji Pekerja — rincian upah + aksi unduh PDF / bagikan WhatsApp. */
export default function SlipGajiPage() {
  const [feedback, setFeedback] = useState<string | null>(null);

  return (
    <main className="flex flex-col gap-gutter-lg pt-gutter-sm pb-gutter-lg">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-text">
            Slip Gaji Pekerja
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">{SLIP.period}</p>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={() => setFeedback(SLIP_FEEDBACK.pdf)}
            className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-secondary text-light-on-primary shadow-[0_4px_14px_rgba(22,163,74,0.22)] font-label text-label-lg hover:bg-secondary/90 transition-colors duration-state-change cursor-pointer"
          >
            <FileText className="w-4 h-4" aria-hidden="true" />
            <span>Unduh PDF</span>
          </button>
          <button
            type="button"
            onClick={() => setFeedback(SLIP_FEEDBACK.wa)}
            className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-mint-bg text-mint-text font-label text-label-lg cursor-pointer"
          >
            <Share2 className="w-4 h-4" aria-hidden="true" />
            <span>Bagikan ke WhatsApp</span>
          </button>
        </div>
      </section>

      {feedback ? (
        <div className="rounded-md bg-mint-bg text-mint-text px-gutter-md py-gutter-sm font-label text-label-sm">
          {feedback}
        </div>
      ) : null}

      {/* Kartu slip */}
      <Card className="flex flex-col gap-gutter-lg">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md border-b border-track pb-gutter-md">
          <div>
            <span className="font-headline text-title-lg text-navy">{SLIP.business}</span>
            <p className="font-body text-body-md text-light-on-surface-variant">{SLIP.number}</p>
          </div>
          <div className="bg-navy text-light-on-primary rounded-card px-gutter-lg py-gutter-md">
            <span className="font-label text-label-sm text-light-on-primary/80">Total Diterima Bersih</span>
            <p className="font-display text-display-md-mobile text-light-on-primary tabular-nums">
              {SLIP.total}
            </p>
          </div>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-track text-light-on-surface-variant">
                <th scope="col" className="py-gutter-sm pr-gutter-md font-label text-label-sm">Rincian Job</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Jumlah Diterima</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Tarif</th>
                <th scope="col" className="py-gutter-sm pl-gutter-md font-label text-label-sm text-right">
                  Subtotal
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-track">
              {SLIP_ROWS.map((row) => (
                <tr key={row.label} className="h-14">
                  <td
                    className={`pr-gutter-md font-label text-label-lg ${
                      row.tone === "success"
                        ? "text-mint-text"
                        : row.tone === "danger"
                          ? "text-red-text"
                          : "text-text"
                    }`}
                  >
                    {row.label}
                  </td>
                  <td className="px-gutter-md font-body text-body-md tabular-nums">{row.qty}</td>
                  <td className="px-gutter-md font-body text-body-md tabular-nums">{row.rate}</td>
                  <td
                    className={`pl-gutter-md font-label text-label-lg text-right tabular-nums ${
                      row.tone === "success"
                        ? "text-mint-text"
                        : row.tone === "danger"
                          ? "text-red-text"
                          : "text-text"
                    }`}
                  >
                    {row.subtotal}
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
