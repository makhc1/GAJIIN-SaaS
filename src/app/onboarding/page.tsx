"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { CircleCheckBig, Package, Scissors, Sparkles, Video } from "lucide-react";
import { Field, inputClass } from "@/components/ui/field";
import { ONBOARDING_STEPS, TEMPLATES, type TemplateOption } from "@/lib/data";

const TEMPLATE_ICONS: Record<TemplateOption["icon"], React.ComponentType<{ className?: string }>> = {
  scissors: Scissors,
  video: Video,
  package: Package,
  sparkles: Sparkles,
};

/** Halaman onboarding 3 langkah: pilih template → job & tarif → undang pekerja. */
export default function OnboardingPage() {
  const [step, setStep] = useState(1);
  const [templateId, setTemplateId] = useState("konveksi");

  return (
    <div className="min-h-screen max-w-[1440px] mx-auto px-gutter-md md:px-gutter-xl pt-gutter-md pb-gutter-lg flex flex-col gap-gutter-lg">
      {/* Header onboarding minimal */}
      <header className="flex items-center justify-between gap-gutter-md">
        <Link href="/dashboard" aria-label="gajiin" className="inline-flex items-center">
          <Image
            src="/images/logo-gajiin.png"
            alt="Logo gajiin"
            width={110}
            height={44}
            className="h-[38px] w-auto"
          />
        </Link>

        {/* Indikator pill 3 langkah */}
        <div className="inline-flex items-center gap-gutter-xs p-1 rounded-full bg-surface shadow-[0_4px_20px_rgba(15,23,42,0.05)]">
          {ONBOARDING_STEPS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={`px-gutter-md py-1.5 rounded-full font-label text-label-sm cursor-pointer ${
                step === s.id
                  ? "bg-navy text-light-on-primary"
                  : "text-light-on-surface-variant"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </header>

      <main className="flex flex-col gap-gutter-lg pt-gutter-sm">
        {/* Langkah 1: Pilih template */}
        {step === 1 ? (
          <section className="flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-text">
                Pilih template usaha kamu
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Kami siapkan jenis job, satuan, dan bukti kerja awal agar bisa langsung dipakai.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
              {TEMPLATES.map((t) => {
                const Icon = TEMPLATE_ICONS[t.icon];
                const isSelected = templateId === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTemplateId(t.id)}
                    className={`text-left bg-surface rounded-card p-card-pad shadow-[0_4px_20px_rgba(15,23,42,0.05)] flex flex-col gap-gutter-md cursor-pointer ${
                      isSelected
                        ? "ring-2 ring-navy"
                        : "hover:shadow-[0_8px_24px_rgba(15,23,42,0.09)]"
                    }`}
                  >
                    <span
                      className={`w-11 h-11 rounded-full inline-flex items-center justify-center ${
                        isSelected ? "bg-navy text-light-on-primary" : "bg-track text-navy"
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <div>
                      <h2 className="font-title text-title-lg text-text">{t.title}</h2>
                      <p className="font-body text-body-md text-light-on-surface-variant mt-1">{t.desc}</p>
                    </div>
                    {isSelected ? (
                      <span className="self-start px-gutter-sm py-0.5 rounded-full bg-mint-bg text-mint-text font-label text-label-sm">
                        Dipilih
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-gutter-xl py-2.5 rounded-full bg-navy text-light-on-primary shadow-[0_4px_14px_rgba(37,99,235,0.22)] font-label text-label-lg hover:bg-navy-light transition-colors duration-state-change cursor-pointer"
              >
                Lanjut ke Job &amp; Tarif
              </button>
            </div>
          </section>
        ) : null}

        {/* Langkah 2: Isi job & tarif */}
        {step === 2 ? (
          <section className="bg-surface rounded-card p-card-pad shadow-[0_4px_20px_rgba(15,23,42,0.05)] flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-title text-title-lg text-text">
                Atur Job &amp; Tarif Awal (Template Konveksi)
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Tarif ini menjadi tarif standar dan bisa disesuaikan per pekerja kapan saja.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
              <Field label="Nama Job">
                <input type="text" defaultValue="Jahit Kemeja" className={inputClass} />
              </Field>
              <Field label="Satuan">
                <input type="text" defaultValue="per pcs" className={inputClass} />
              </Field>
              <Field label="Tarif Default (Rp)">
                <input type="text" defaultValue="3000" className={`${inputClass} tabular-nums`} />
              </Field>
            </div>

            <div className="flex items-center justify-between pt-gutter-sm">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-gutter-lg py-2.5 rounded-full bg-secondary text-light-on-primary font-label text-label-lg hover:bg-secondary/90 transition-colors duration-state-change cursor-pointer"
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-gutter-xl py-2.5 rounded-full bg-navy text-light-on-primary font-label text-label-lg cursor-pointer"
              >
                Lanjut Undang Pekerja
              </button>
            </div>
          </section>
        ) : null}

        {/* Langkah 3: Undang pekerja */}
        {step === 3 ? (
          <section className="bg-surface rounded-card p-card-pad shadow-[0_4px_20px_rgba(15,23,42,0.05)] flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-title text-title-lg text-text">Undang Pekerja Pertama</h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Pekerja akan menerima tautan HP untuk melihat tugas dan lapor hasil kerja.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <Field label="Nama Pekerja">
                <input type="text" defaultValue="Ani Lestari" className={inputClass} />
              </Field>
              <Field label="Nomor WhatsApp">
                <input type="tel" defaultValue="0812-3456-7890" className={`${inputClass} tabular-nums`} />
              </Field>
            </div>

            <div className="rounded-md bg-mint-bg text-mint-text px-gutter-md py-gutter-sm flex items-center gap-gutter-sm">
              <CircleCheckBig className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="font-label text-label-sm">
                Siap! Workspace Konveksi Nusantara akan langsung aktif setelah ini.
              </span>
            </div>

            <div className="flex items-center justify-between pt-gutter-sm">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-gutter-lg py-2.5 rounded-full bg-secondary text-light-on-primary font-label text-label-lg hover:bg-secondary/90 transition-colors duration-state-change cursor-pointer"
              >
                Kembali
              </button>
              <Link
                href="/dashboard"
                className="px-gutter-xl py-2.5 rounded-full bg-navy text-light-on-primary shadow-[0_4px_14px_rgba(37,99,235,0.22)] font-label text-label-lg"
              >
                Selesai &amp; Masuk Dashboard
              </Link>
            </div>
          </section>
        ) : null}
      </main>
    </div>
  );
}
