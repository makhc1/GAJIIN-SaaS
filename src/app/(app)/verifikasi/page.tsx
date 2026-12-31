"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Field, inputSolidClass } from "@/components/ui/field";
import { VERIF_DEFAULT, VERIF_QUEUE } from "@/lib/data";

/** Halaman Verifikasi Setoran — antrean QC + pratinjau bukti + aksi terima/tolak. */
export default function VerifikasiPage() {
  const [selectedId, setSelectedId] = useState(VERIF_QUEUE[0].id);
  const [banner, setBanner] = useState<string | null>(null);
  const selected = VERIF_QUEUE.find((v) => v.id === selectedId) ?? VERIF_QUEUE[0];
  const menunggu = VERIF_QUEUE.filter((v) => v.status === "Menunggu").length;

  const accept = () => setBanner(VERIF_DEFAULT.banner);

  return (
    <main className="flex flex-col gap-gutter-lg pt-gutter-sm pb-gutter-lg">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-text">
            Verifikasi Setoran
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Tinjau bukti kerja sebelum jumlah diterima masuk ke perhitungan payroll
          </p>
        </div>
        <span className="px-gutter-md py-gutter-xs rounded-full bg-surface shadow-[0_4px_20px_rgba(15,23,42,0.05)] font-label text-label-sm text-navy">
          {menunggu} setoran menunggu QC
        </span>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Antrean setoran (5 kolom) */}
        <div className="lg:col-span-5 flex flex-col gap-gutter-md">
          {VERIF_QUEUE.map((item) => {
            const isSelected = item.id === selectedId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedId(item.id);
                  setBanner(null);
                }}
                className={`bg-surface rounded-card p-card-pad shadow-[0_4px_20px_rgba(15,23,42,0.05)] text-left flex flex-col gap-gutter-sm cursor-pointer ${
                  isSelected ? "ring-2 ring-navy" : ""
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-lg text-text">
                    {item.name} · {item.job}
                  </span>
                  <Badge tone={item.status === "Menunggu" ? "warning" : "success"}>{item.status}</Badge>
                </div>
                <p className="font-body text-body-md text-light-on-surface-variant tabular-nums">
                  {item.summary}
                </p>
              </button>
            );
          })}
        </div>

        {/* Pratinjau bukti & aksi (7 kolom) */}
        <Card className="lg:col-span-7 flex flex-col gap-gutter-lg">
          <header className="flex items-center justify-between">
            <div>
              <h2 className="font-title text-title-lg text-text">Pratinjau Bukti: {selected.name}</h2>
              <p className="font-label text-label-sm text-light-on-surface-variant">
                {selected.sentMeta} · {selected.job}
              </p>
            </div>
            <span className="font-title text-title-lg text-navy tabular-nums">{selected.qtyLabel}</span>
          </header>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/bukti-jahit.png"
              alt={`Foto bukti kerja ${selected.job}`}
              className="w-full h-56 object-cover rounded-md"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/bukti-paket.png"
              alt="Foto bukti pengiriman paket"
              className="w-full h-56 object-cover rounded-md opacity-80"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md bg-bg rounded-md p-gutter-md">
            <Field label="Jumlah Diterima (untuk Terima Sebagian)">
              <input
                id="qc-accept"
                type="number"
                defaultValue={VERIF_DEFAULT.accept}
                className={`${inputSolidClass} tabular-nums`}
              />
            </Field>
            <Field label="Catatan / Alasan Penolakan">
              <input
                id="qc-note"
                type="text"
                defaultValue={VERIF_DEFAULT.note}
                className={inputSolidClass}
              />
            </Field>
          </div>

          {banner ? (
            <div className="rounded-md bg-mint-bg text-mint-text px-gutter-md py-gutter-sm font-label text-label-sm">
              {banner}
            </div>
          ) : null}

          <footer className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              onClick={accept}
              className="px-gutter-lg py-2.5 rounded-full bg-navy text-light-on-primary font-label text-label-lg hover:bg-navy-light cursor-pointer"
            >
              Terima Semua (120)
            </button>
            <button
              type="button"
              onClick={accept}
              className="px-gutter-lg py-2.5 rounded-full bg-mint-bg text-mint-text font-label text-label-lg cursor-pointer"
            >
              Terima Sebagian (115)
            </button>
            <button
              type="button"
              className="px-gutter-lg py-2.5 rounded-full bg-red-bg text-red-text font-label text-label-lg cursor-pointer"
            >
              Tolak
            </button>
          </footer>
        </Card>
      </section>
    </main>
  );
}
