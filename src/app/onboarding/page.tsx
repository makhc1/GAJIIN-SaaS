"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CircleCheckBig, Package, Scissors, Sparkles, Video } from "lucide-react";
import { Field, inputClass } from "@/components/ui/field";
import { ONBOARDING_STEPS, TEMPLATES, type TemplateOption } from "@/lib/data";
import { apiFetch } from "@/lib/client-api";

const TEMPLATE_ICONS: Record<TemplateOption["icon"], React.ComponentType<{ className?: string }>> = {
  scissors: Scissors,
  video: Video,
  package: Package,
  sparkles: Sparkles,
};

const TEMPLATE_DEFAULTS: Record<
  string,
  { sector: string; jobName: string; unit: string; rate: string; dailyAvg: string }
> = {
  konveksi: {
    sector: "Konveksi",
    jobName: "Jahit Kemeja",
    unit: "pcs",
    rate: "3000",
    dailyAvg: "100",
  },
  agensi: {
    sector: "Agensi konten",
    jobName: "Edit Video Reels",
    unit: "konten",
    rate: "125000",
    dailyAvg: "5",
  },
  kurir: {
    sector: "Kurir lokal",
    jobName: "Antar Paket",
    unit: "paket",
    rate: "4000",
    dailyAvg: "60",
  },
  kosong: {
    sector: "Konveksi",
    jobName: "",
    unit: "pcs",
    rate: "",
    dailyAvg: "50",
  },
};

/** Halaman onboarding 3 langkah — menyimpan tarif & pekerja awal ke database. */
export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [templateId, setTemplateId] = useState("konveksi");

  const [jobName, setJobName] = useState(TEMPLATE_DEFAULTS.konveksi.jobName);
  const [unit, setUnit] = useState(TEMPLATE_DEFAULTS.konveksi.unit);
  const [rate, setRate] = useState(TEMPLATE_DEFAULTS.konveksi.rate);

  const [workerName, setWorkerName] = useState("");
  const [workerPhone, setWorkerPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectTemplate = (id: string) => {
    setTemplateId(id);
    const preset = TEMPLATE_DEFAULTS[id] ?? TEMPLATE_DEFAULTS.konveksi;
    setJobName(preset.jobName);
    setUnit(preset.unit);
    setRate(preset.rate);
    setError(null);
  };

  const finishOnboarding = async () => {
    setError(null);
    const preset = TEMPLATE_DEFAULTS[templateId] ?? TEMPLATE_DEFAULTS.konveksi;
    const trimmedJob = jobName.trim();
    const trimmedUnit = unit.trim();
    const rateNum = Number(rate);
    const trimmedWorker = workerName.trim();

    if (trimmedJob && (!trimmedUnit || !Number.isFinite(rateNum) || rateNum <= 0)) {
      setError("Jika mengisi Nama Job, pastikan Satuan dan Tarif (> 0) terisi valid.");
      return;
    }

    setSaving(true);
    try {
      if (trimmedJob) {
        await apiFetch("/api/job-rates", {
          method: "POST",
          body: JSON.stringify({
            job_name: trimmedJob,
            sector: preset.sector,
            unit: trimmedUnit,
            default_rate: rateNum,
          }),
        });
      }
      if (trimmedWorker) {
        await apiFetch("/api/workers", {
          method: "POST",
          body: JSON.stringify({
            name: trimmedWorker,
            phone: workerPhone.trim() || undefined,
            sector: preset.sector,
            daily_avg_output: Number(preset.dailyAvg) || 100,
          }),
        });
      }
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan setup awal.");
    } finally {
      setSaving(false);
    }
  };

  const selectedTemplate = TEMPLATES.find((t) => t.id === templateId) ?? TEMPLATES[0];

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
                Kami siapkan jenis job, satuan, dan bidang awal agar bisa langsung dipakai.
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
                    onClick={() => selectTemplate(t.id)}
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
                Atur Job &amp; Tarif Awal (Template {selectedTemplate.title})
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Kosongkan jika ingin melewati langkah ini dan langsung menggunakan data yang sudah ada.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
              <Field label="Nama Job">
                <input
                  type="text"
                  value={jobName}
                  onChange={(e) => setJobName(e.target.value)}
                  placeholder="Contoh: Jahit Kemeja"
                  className={inputClass}
                />
              </Field>
              <Field label="Satuan">
                <input
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="pcs / konten / paket"
                  className={inputClass}
                />
              </Field>
              <Field label="Tarif Default (Rp)">
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={rate}
                  onChange={(e) => setRate(e.target.value)}
                  placeholder="3000"
                  className={`${inputClass} tabular-nums`}
                />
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
                Tambahkan pekerja baru ke database atau kosongkan untuk langsung menuju dashboard.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <Field label="Nama Pekerja">
                <input
                  type="text"
                  value={workerName}
                  onChange={(e) => setWorkerName(e.target.value)}
                  placeholder="Contoh: Siti Rahmawati"
                  className={inputClass}
                />
              </Field>
              <Field label="Nomor WhatsApp">
                <input
                  type="tel"
                  value={workerPhone}
                  onChange={(e) => setWorkerPhone(e.target.value)}
                  placeholder="0812-3456-7890"
                  className={`${inputClass} tabular-nums`}
                />
              </Field>
            </div>

            {error ? (
              <div className="rounded-md bg-red-bg text-red-text px-gutter-md py-gutter-sm font-label text-label-sm">
                {error}
              </div>
            ) : null}

            <div className="rounded-md bg-mint-bg text-mint-text px-gutter-md py-gutter-sm flex items-center gap-gutter-sm">
              <CircleCheckBig className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="font-label text-label-sm">
                Siap! Data yang diisi akan langsung tersimpan ke database workspace.
              </span>
            </div>

            <div className="flex items-center justify-between pt-gutter-sm">
              <button
                type="button"
                onClick={() => setStep(2)}
                disabled={saving}
                className="px-gutter-lg py-2.5 rounded-full bg-secondary text-light-on-primary font-label text-label-lg hover:bg-secondary/90 transition-colors duration-state-change cursor-pointer disabled:opacity-60"
              >
                Kembali
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void finishOnboarding()}
                className="px-gutter-xl py-2.5 rounded-full bg-navy text-light-on-primary shadow-[0_4px_14px_rgba(37,99,235,0.22)] font-label text-label-lg cursor-pointer disabled:opacity-60"
              >
                {saving ? "Menyimpan..." : "Selesai & Masuk Dashboard"}
              </button>
            </div>
          </section>
        ) : null}
      </main>
    </div>
  );
}
