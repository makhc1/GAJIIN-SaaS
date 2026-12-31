"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { Badge, statusTone } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Drawer } from "@/components/ui/drawer";
import { Field, inputClass } from "@/components/ui/field";
import { WORKERS } from "@/lib/data";

/** Halaman Pekerja — daftar pekerja + detail profil + drawer tambah pekerja. */
export default function PekerjaPage() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [inviteOpen, setInviteOpen] = useState(false);
  const selected = WORKERS[selectedIdx];
  const aktifCount = WORKERS.filter((w) => w.status === "Aktif").length;

  return (
    <>
      <main className="flex flex-col gap-gutter-lg pt-gutter-sm pb-gutter-lg">
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-text">Pekerja</h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {aktifCount} pekerja aktif · Pantau riwayat job, kasbon, dan total penghasilan
            </p>
          </div>
          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-navy text-light-on-primary shadow-[0_4px_14px_rgba(37,99,235,0.22)] font-label text-label-lg hover:bg-navy-light cursor-pointer"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            <span>Tambah Pekerja</span>
          </button>
        </section>

        {/* Grid terbagi: Daftar Pekerja + Detail Profil */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* Daftar pekerja (7 kolom) */}
          <Card className="lg:col-span-7">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-track text-light-on-surface-variant">
                    <th scope="col" className="py-gutter-sm pr-gutter-md font-label text-label-sm">Nama</th>
                    <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Bidang</th>
                    <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Kasbon</th>
                    <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Total Periode</th>
                    <th scope="col" className="py-gutter-sm pl-gutter-md font-label text-label-sm">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-track">
                  {WORKERS.map((worker, idx) => {
                    const isSelected = idx === selectedIdx;
                    return (
                      <tr
                        key={worker.name}
                        onClick={() => setSelectedIdx(idx)}
                        className={`h-14 cursor-pointer ${
                          isSelected ? "bg-bg/50" : "hover:bg-bg/60"
                        } transition-colors duration-state-change`}
                      >
                        <td
                          className={`pr-gutter-md font-label text-label-lg ${
                            isSelected ? "text-navy" : "text-text"
                          }`}
                        >
                          {worker.name}
                        </td>
                        <td className="px-gutter-md font-body text-body-md text-light-on-surface-variant">
                          {worker.field}
                        </td>
                        <td className="px-gutter-md font-body text-body-md text-text tabular-nums">
                          {worker.kasbon}
                        </td>
                        <td className="px-gutter-md font-label text-label-lg text-text tabular-nums">
                          {worker.total}
                        </td>
                        <td className="pl-gutter-md">
                          <Badge tone={statusTone(worker.status)}>{worker.status}</Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Detail profil pekerja (5 kolom) */}
          <Card className="lg:col-span-5 flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between">
              <div>
                <h2 className="font-title text-title-lg text-text">{selected.name}</h2>
                <p className="font-label text-label-sm text-light-on-surface-variant">{selected.meta}</p>
              </div>
              <Badge tone="success">{selected.badge}</Badge>
            </header>

            <div className="grid grid-cols-2 gap-gutter-md">
              <div className="rounded-md bg-navy text-light-on-primary p-gutter-md">
                <span className="font-label text-label-sm text-light-on-primary/80">Total Penghasilan</span>
                <p className="font-title text-title-lg tabular-nums mt-1">{selected.total}</p>
              </div>
              <div className="rounded-md bg-bg p-gutter-md">
                <span className="font-label text-label-sm text-light-on-surface-variant">Sisa Kasbon</span>
                <p className="font-title text-title-lg text-text tabular-nums mt-1">{selected.kasbon}</p>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <h3 className="font-label text-label-lg text-text">Riwayat Job Terbaru</h3>
              <div className="divide-y divide-track">
                {selected.history.map((h) => (
                  <div key={h.job} className="py-gutter-sm flex items-center justify-between">
                    <div>
                      <p className="font-label text-label-lg text-text">{h.job}</p>
                      <p className="font-label text-label-sm text-light-on-surface-variant">{h.detail}</p>
                    </div>
                    <span
                      className={`font-label text-label-lg tabular-nums ${
                        h.highlight ? "text-mint-text" : "text-text"
                      }`}
                    >
                      {h.amount}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </section>
      </main>

      {/* Drawer kanan: Tambah Pekerja */}
      <Drawer
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Tambah Pekerja Baru"
        width="sm:w-[400px]"
        footer={
          <button
            type="button"
            onClick={() => setInviteOpen(false)}
            className="w-full py-2.5 rounded-full bg-navy text-light-on-primary font-label text-label-lg cursor-pointer"
          >
            Kirim Undangan
          </button>
        }
      >
        <div className="flex flex-col gap-gutter-md">
          <Field label="Nama Lengkap">
            <input type="text" placeholder="Sari Wulandari" className={inputClass} />
          </Field>
          <Field label="Nomor WhatsApp">
            <input type="tel" placeholder="0813-xxxx-xxxx" className={inputClass} />
          </Field>
        </div>
      </Drawer>
    </>
  );
}
