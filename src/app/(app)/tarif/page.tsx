"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Badge, statusTone } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Drawer } from "@/components/ui/drawer";
import { Field, inputClass } from "@/components/ui/field";
import { TARIFS } from "@/lib/data";

/** Halaman Master Job & Tarif — tabel tarif + drawer tambah/ubah tarif. */
export default function TarifPage() {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <>
      <main className="flex flex-col gap-gutter-lg pt-gutter-sm pb-gutter-lg">
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-text">
              Master Job &amp; Tarif
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Tarif disalin saat job dicatat sehingga perubahan tarif baru tidak mengubah job lama
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-navy text-light-on-primary shadow-[0_4px_14px_rgba(37,99,235,0.22)] font-label text-label-lg cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Tambah Tarif</span>
          </button>
        </section>

        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-track text-light-on-surface-variant">
                  <th scope="col" className="py-gutter-sm pr-gutter-md font-label text-label-sm">Jenis Job</th>
                  <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Satuan</th>
                  <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Tarif Default</th>
                  <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Tarif Khusus</th>
                  <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Berlaku Mulai</th>
                  <th scope="col" className="py-gutter-sm pl-gutter-md font-label text-label-sm">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-track">
                {TARIFS.map((t) => (
                  <tr key={t.job} className="h-14">
                    <td className="pr-gutter-md font-label text-label-lg text-text">{t.job}</td>
                    <td className="px-gutter-md font-body text-body-md text-light-on-surface-variant">{t.unit}</td>
                    <td className="px-gutter-md font-label text-label-lg text-text tabular-nums">{t.rate}</td>
                    <td
                      className={`px-gutter-md font-body text-body-md ${
                        t.specialNavy ? "text-navy" : "text-light-on-surface-variant"
                      }`}
                    >
                      {t.special}
                    </td>
                    <td className="px-gutter-md font-body text-body-md text-light-on-surface-variant">{t.since}</td>
                    <td className="pl-gutter-md">
                      <Badge tone={statusTone(t.status)}>{t.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </main>

      {/* Drawer kanan: Tambah / Ubah Tarif */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Tambah / Ubah Tarif"
        width="sm:w-[400px]"
        footer={
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="w-full py-2.5 rounded-full bg-navy text-light-on-primary font-label text-label-lg cursor-pointer"
          >
            Simpan Tarif
          </button>
        }
      >
        <div className="flex flex-col gap-gutter-md">
          <Field label="Jenis Job">
            <input type="text" defaultValue="Antar Paket" className={inputClass} />
          </Field>
          <Field label="Tarif Baru (Rp)">
            <input type="number" defaultValue={4000} className={`${inputClass} tabular-nums`} />
          </Field>
          <Field label="Tanggal Berlaku">
            <input type="date" defaultValue="2027-01-01" className={inputClass} />
          </Field>
        </div>
      </Drawer>
    </>
  );
}
