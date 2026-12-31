"use client";

import { useState } from "react";
import { AlertTriangle, Briefcase, Plus } from "lucide-react";
import { Badge, statusTone } from "@/components/ui/badge";
import { Drawer } from "@/components/ui/drawer";
import { Field, inputClass } from "@/components/ui/field";
import {
  JOBS,
  JOB_DETAIL,
  JOB_STATUS_FILTERS,
  type JobRow,
  type JobStatus,
  type JobViewState,
} from "@/lib/data";

/**
 * Halaman Daftar Job — filter status, switcher state (Normal/Loading/Kosong/Error),
 * tabel job, dan drawer Detail & Bukti / Buat Job.
 */
export default function JobPage() {
  const [statusFilter, setStatusFilter] = useState<JobStatus | "all">("all");
  const [viewState, setViewState] = useState<JobViewState>("normal");
  const [drawer, setDrawer] = useState<"detail" | "create" | null>(null);

  const filtered: JobRow[] =
    statusFilter === "all" ? JOBS : JOBS.filter((j) => j.status === statusFilter);
  const showEmpty = viewState === "empty" || (viewState === "normal" && filtered.length === 0);

  const closeDrawer = () => setDrawer(null);

  return (
    <>
      <main className="flex flex-col gap-gutter-lg pt-gutter-sm pb-gutter-lg">
        {/* Header halaman */}
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-text">
              Daftar Job
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Pantau penugasan, bukti kerja, dan status verifikasi seluruh usaha
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => setDrawer("create")}
              className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-navy text-light-on-primary shadow-[0_4px_14px_rgba(37,99,235,0.22)] font-label text-label-lg hover:bg-navy-light transition-colors duration-state-change cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Buat Job</span>
            </button>
          </div>
        </section>

        {/* Filter status & state switcher */}
        <section className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div
            role="tablist"
            aria-label="Filter status job"
            className="inline-flex flex-wrap items-center gap-gutter-xs p-1 rounded-full bg-surface shadow-[0_4px_20px_rgba(15,23,42,0.05)]"
          >
            {JOB_STATUS_FILTERS.map((f) => {
              const active = statusFilter === f.key;
              return (
                <button
                  key={f.key}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setStatusFilter(f.key)}
                  className={`px-gutter-md py-1.5 rounded-full font-label text-label-sm cursor-pointer ${
                    active
                      ? "bg-navy text-light-on-primary"
                      : "text-light-on-surface-variant hover:text-text"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-center gap-gutter-xs p-1 rounded-full bg-track">
            {(
              [
                { key: "normal", label: "Normal" },
                { key: "loading", label: "Loading" },
                { key: "empty", label: "Kosong" },
                { key: "error", label: "Error" },
              ] as { key: JobViewState; label: string }[]
            ).map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => setViewState(s.key)}
                className={`px-gutter-sm py-1 rounded-full font-label text-label-sm cursor-pointer ${
                  viewState === s.key
                    ? "bg-surface text-text"
                    : "text-light-on-surface-variant"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </section>

        {/* Kartu tabel */}
        <section className="bg-surface rounded-card p-card-pad shadow-[0_4px_20px_rgba(15,23,42,0.05)]">
          {viewState === "normal" && !showEmpty ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-track text-light-on-surface-variant">
                    <th scope="col" className="py-gutter-sm pr-gutter-md font-label text-label-sm">Job</th>
                    <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Pekerja</th>
                    <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">
                      Jumlah &amp; Satuan
                    </th>
                    <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Tarif</th>
                    <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">
                      Estimasi Upah
                    </th>
                    <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Status</th>
                    <th scope="col" className="py-gutter-sm pl-gutter-md font-label text-label-sm text-right">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-track">
                  {filtered.map((row) => (
                    <tr key={row.job} className="h-14 hover:bg-bg/60 transition-colors duration-state-change">
                      <td className="pr-gutter-md font-label text-label-lg text-text">{row.job}</td>
                      <td className="px-gutter-md font-body text-body-md text-text">{row.worker}</td>
                      <td className="px-gutter-md font-body text-body-md text-text tabular-nums">{row.qty}</td>
                      <td className="px-gutter-md font-body text-body-md text-light-on-surface-variant tabular-nums">
                        {row.rate}
                      </td>
                      <td className="px-gutter-md font-label text-label-lg text-text tabular-nums">
                        {row.estimate}
                      </td>
                      <td className="px-gutter-md">
                        <Badge tone={statusTone(row.status)}>{row.status}</Badge>
                      </td>
                      <td className="pl-gutter-md text-right">
                        <button
                          type="button"
                          onClick={() => setDrawer("detail")}
                          className="px-gutter-md py-1 rounded-full bg-track text-navy font-label text-label-sm hover:bg-bg cursor-pointer"
                        >
                          Detail &amp; Bukti
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          {/* State loading */}
          {viewState === "loading" ? (
            <div className="flex flex-col gap-gutter-md py-gutter-lg">
              <div className="h-12 rounded-md bg-track animate-pulse" />
              <div className="h-12 rounded-md bg-track animate-pulse" />
              <div className="h-12 rounded-md bg-track animate-pulse" />
            </div>
          ) : null}

          {/* State kosong */}
          {showEmpty ? (
            <div className="py-gutter-xl flex flex-col items-center text-center gap-gutter-sm">
              <span className="w-12 h-12 rounded-full bg-track text-navy inline-flex items-center justify-center">
                <Briefcase className="w-6 h-6" aria-hidden="true" />
              </span>
              <h2 className="font-title text-title-lg text-text">Belum ada job di status ini</h2>
              <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
                Buat job baru atau ubah filter status untuk melihat pekerjaan yang sedang berjalan.
              </p>
              <button
                type="button"
                onClick={() => setDrawer("create")}
                className="mt-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-navy text-light-on-primary font-label text-label-lg cursor-pointer"
              >
                Buat Job Pertama
              </button>
            </div>
          ) : null}

          {/* State error */}
          {viewState === "error" ? (
            <div className="py-gutter-xl flex flex-col items-center text-center gap-gutter-sm">
              <span className="w-12 h-12 rounded-full bg-red-bg text-red-text inline-flex items-center justify-center">
                <AlertTriangle className="w-6 h-6" aria-hidden="true" />
              </span>
              <h2 className="font-title text-title-lg text-text">Gagal memuat daftar job</h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Koneksi terputus sementara. Coba muat ulang data.
              </p>
              <button
                type="button"
                onClick={() => setViewState("normal")}
                className="mt-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-navy text-light-on-primary font-label text-label-lg cursor-pointer"
              >
                Coba Lagi
              </button>
            </div>
          ) : null}
        </section>
      </main>

      {/* Drawer kanan: Detail Bukti Kerja / Buat Job */}
      <Drawer
        open={drawer !== null}
        onClose={closeDrawer}
        title={drawer === "create" ? "Buat Job Baru" : "Detail Job & Bukti Kerja"}
        footer={
          <>
            <button
              type="button"
              onClick={closeDrawer}
              className="flex-1 py-2.5 px-gutter-lg rounded-full bg-navy text-light-on-primary font-label text-label-lg cursor-pointer"
            >
              Simpan &amp; Tutup
            </button>
            <button
              type="button"
              onClick={closeDrawer}
              className="py-2.5 px-gutter-lg rounded-full bg-secondary text-light-on-primary font-label text-label-lg hover:bg-secondary/90 transition-colors duration-state-change cursor-pointer"
            >
              Batal
            </button>
          </>
        }
      >
        {drawer === "detail" ? (
          <div className="flex flex-col gap-gutter-md">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/bukti-jahit.png"
              alt="Foto bukti kerja jahit kemeja linen"
              className="w-full h-48 object-cover rounded-md"
            />
            <div className="rounded-md bg-bg p-gutter-md flex flex-col gap-gutter-xs">
              <div className="flex justify-between">
                <span className="text-label-sm text-light-on-surface-variant">Pekerja</span>
                <span className="font-label text-label-lg text-text">{JOB_DETAIL.worker}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-label-sm text-light-on-surface-variant">Setoran / Diterima QC</span>
                <span className="font-label text-label-lg text-text tabular-nums">{JOB_DETAIL.setoran}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-label-sm text-light-on-surface-variant">Upah Bersih</span>
                <span className="font-label text-label-lg text-mint-text tabular-nums">
                  {JOB_DETAIL.upahBersih}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <form className="flex flex-col gap-gutter-md" onSubmit={(e) => e.preventDefault()}>
            <Field label="Nama Job">
              <input type="text" placeholder="Contoh: Jahit Kemeja Oxford" className={inputClass} />
            </Field>
            <div className="grid grid-cols-2 gap-gutter-md">
              <Field label="Pekerja">
                <select className={inputClass} defaultValue="Ani Lestari">
                  <option>Ani Lestari</option>
                  <option>Rina Kusuma</option>
                  <option>Budi Santoso</option>
                </select>
              </Field>
              <Field label="Target Jumlah">
                <input type="number" defaultValue={100} className={`${inputClass} tabular-nums`} />
              </Field>
            </div>
          </form>
        )}
      </Drawer>
    </>
  );
}
