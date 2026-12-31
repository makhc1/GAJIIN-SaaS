"use client";

import Image from "next/image";
import { useState } from "react";
import { Camera, House, Receipt, User } from "lucide-react";
import { Badge, statusTone } from "@/components/ui/badge";
import { Field, inputClass } from "@/components/ui/field";
import { MOBILE_TABS, MOBILE_TASKS, type MobileTab } from "@/lib/data";

/**
 * Tampilan mobile pekerja (max-width 390px) — beranda, lapor hasil,
 * slip gaji, profil, dengan navigasi bawah tetap.
 */
export default function PekerjaMobilePage() {
  const [tab, setTab] = useState<MobileTab>("beranda");

  return (
    <div className="min-h-screen max-w-[390px] mx-auto px-gutter-md pt-gutter-md pb-24 flex flex-col gap-gutter-md">
      {/* Header atas mobile */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-gutter-xs">
          <Image
            src="/images/logo-gajiin.png"
            alt="Logo gajiin"
            width={90}
            height={36}
            className="h-[30px] w-auto"
          />
        </div>
        <div className="flex items-center gap-gutter-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant">Ani Lestari</span>
          <span className="w-8 h-8 rounded-full bg-navy text-light-on-primary inline-flex items-center justify-center font-label text-label-sm">
            AL
          </span>
        </div>
      </header>

      {/* Tab 1: Beranda */}
      {tab === "beranda" ? (
        <main className="flex flex-col gap-gutter-md">
          {/* Kartu navy estimasi upah */}
          <article className="bg-navy text-light-on-primary rounded-card p-card-pad shadow-[0_8px_24px_rgba(37,99,235,0.22)] flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-light-on-primary/80">Estimasi upah saya</span>
              <Badge tone="success" className="px-gutter-sm py-0.5">
                15–21 Des
              </Badge>
            </div>
            <span className="font-display text-display-md-mobile text-light-on-primary tabular-nums">
              Rp1.435.000
            </span>
            <span className="font-label text-label-sm text-light-on-primary/75">
              400 pcs diterima · potong kasbon Rp100.000
            </span>
          </article>

          {/* CTA utama besar */}
          <button
            type="button"
            onClick={() => setTab("lapor")}
            className="w-full py-3.5 px-gutter-lg rounded-full bg-navy text-light-on-primary shadow-[0_4px_14px_rgba(37,99,235,0.25)] font-label text-label-lg inline-flex items-center justify-center gap-gutter-sm cursor-pointer"
          >
            <Camera className="w-5 h-5" aria-hidden="true" />
            <span>Lapor hasil kerja</span>
          </button>

          {/* Daftar job aktif */}
          <section className="flex flex-col gap-gutter-sm">
            <h2 className="font-title text-title-lg text-text">Tugas Saya</h2>
            {MOBILE_TASKS.map((task) => (
              <article
                key={task.job}
                className="bg-surface rounded-card p-gutter-md shadow-[0_4px_20px_rgba(15,23,42,0.05)] flex flex-col gap-gutter-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-lg text-text">{task.job}</span>
                  <Badge tone={statusTone(task.status)} className="px-gutter-sm py-0.5">
                    {task.status}
                  </Badge>
                </div>
                <p className="font-body text-body-md text-light-on-surface-variant tabular-nums">
                  {task.meta}
                </p>
              </article>
            ))}
          </section>
        </main>
      ) : null}

      {/* Tab 2: Lapor hasil */}
      {tab === "lapor" ? (
        <section className="flex flex-col gap-gutter-md">
          <h1 className="font-headline text-headline-lg-mobile text-text">Lapor Hasil</h1>
          <div className="bg-surface rounded-card p-card-pad shadow-[0_4px_20px_rgba(15,23,42,0.05)] flex flex-col gap-gutter-md">
            <Field label="Pilih Job">
              <select className={inputClass} defaultValue="Jahit Tunik Katun (Rp4.000/pcs)">
                <option>Jahit Tunik Katun (Rp4.000/pcs)</option>
                <option>Jahit Kemeja Linen</option>
              </select>
            </Field>
            <Field label="Jumlah Selesai (pcs)">
              <input type="number" defaultValue={65} className={`${inputClass} tabular-nums`} />
            </Field>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm">Unggah Foto Bukti</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/bukti-jahit.png"
                alt="Pratinjau foto hasil jahit"
                className="w-full h-36 object-cover rounded-md"
              />
            </div>
            <button
              type="button"
              onClick={() => setTab("beranda")}
              className="w-full py-3 rounded-full bg-navy text-light-on-primary font-label text-label-lg cursor-pointer"
            >
              Kirim Laporan
            </button>
          </div>
        </section>
      ) : null}

      {/* Tab 3: Slip gaji */}
      {tab === "slip" ? (
        <section className="flex flex-col gap-gutter-md">
          <h1 className="font-headline text-headline-lg-mobile text-text">Slip Gaji</h1>
          <article className="bg-surface rounded-card p-card-pad shadow-[0_4px_20px_rgba(15,23,42,0.05)] flex flex-col gap-gutter-sm">
            <div className="flex justify-between">
              <span className="font-label text-label-lg">8–14 Des 2026</span>
              <Badge tone="success" className="px-gutter-sm py-0.5">
                Dibayar
              </Badge>
            </div>
            <p className="font-display text-display-md-mobile text-navy tabular-nums">Rp1.320.000</p>
            <p className="font-body text-body-md text-light-on-surface-variant">
              330 pcs · Lunas ditransfer 14 Des
            </p>
          </article>
        </section>
      ) : null}

      {/* Tab 4: Profil */}
      {tab === "profil" ? (
        <section className="flex flex-col gap-gutter-md">
          <h1 className="font-headline text-headline-lg-mobile text-text">Profil Pekerja</h1>
          <article className="bg-surface rounded-card p-card-pad shadow-[0_4px_20px_rgba(15,23,42,0.05)] flex flex-col gap-gutter-sm">
            <p className="font-title text-title-lg">Ani Lestari</p>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Penjahit Senior · Konveksi Nusantara
            </p>
            <p className="font-body text-body-md text-text tabular-nums">Sisa Kasbon: Rp200.000</p>
          </article>
        </section>
      ) : null}

      {/* Navigasi bawah tetap */}
      <nav
        aria-label="Navigasi bawah pekerja"
        className="fixed bottom-0 left-0 right-0 max-w-[390px] mx-auto bg-surface shadow-[0_-4px_20px_rgba(15,23,42,0.06)] px-gutter-md py-gutter-sm grid grid-cols-4 gap-gutter-xs"
      >
        {MOBILE_TABS.map((t) => {
          const active = tab === t.id;
          const Icon = t.id === "beranda" ? House : t.id === "lapor" ? Camera : t.id === "slip" ? Receipt : User;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex flex-col items-center gap-0.5 font-label text-label-sm cursor-pointer ${
                active ? "text-navy" : "text-light-on-surface-variant"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
