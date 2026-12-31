"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Field, inputClass } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";
import { apiFetch } from "@/lib/client-api";

const STORAGE_KEY = "gajiin_workspace_prefs";

interface WorkspacePrefs {
  businessName: string;
  defaultPeriod: string;
  warnAnomaly: boolean;
  remindPayroll: boolean;
}

const DEFAULT_PREFS: WorkspacePrefs = {
  businessName: "Konveksi Nusantara",
  defaultPeriod: "Mingguan (Setiap Minggu)",
  warnAnomaly: true,
  remindPayroll: true,
};

/** Halaman Pengaturan Workspace — jumlah pekerja live dari API + preferensi workspace lokal. */
export default function PengaturanPage() {
  const [workerCount, setWorkerCount] = useState<number | null>(null);
  const [prefs, setPrefs] = useState<WorkspacePrefs>(DEFAULT_PREFS);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<WorkspacePrefs>;
        setPrefs((prev) => ({ ...prev, ...parsed }));
      }
    } catch {
      // Abaikan jika storage tidak tersedia
    }

    apiFetch<{ data: Array<{ id: string; status: string }> }>("/api/workers")
      .then((res) => setWorkerCount((res.data ?? []).filter((w) => w.status === "Aktif").length))
      .catch(() => setWorkerCount(null));
  }, []);

  const savePrefs = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
      setSavedNotice("Preferensi workspace disimpan di browser ini.");
    } catch {
      setSavedNotice("Gagal menyimpan preferensi di browser.");
    }
  };

  return (
    <main className="flex flex-col gap-gutter-lg pt-gutter-sm pb-gutter-lg">
      <div className="flex flex-col gap-gutter-xs">
        <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-text">
          Pengaturan Workspace
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Kelola profil usaha, hak akses peran, dan pengingat notifikasi
        </p>
      </div>

      {savedNotice ? (
        <div className="rounded-md bg-mint-bg text-mint-text px-gutter-md py-gutter-sm font-label text-label-sm">
          {savedNotice}
        </div>
      ) : null}

      {/* Profil usaha */}
      <Card className="flex flex-col gap-gutter-md">
        <h2 className="font-title text-title-lg text-text">Profil Usaha</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <Field label="Nama Usaha">
            <input
              type="text"
              value={prefs.businessName}
              onChange={(e) => {
                setPrefs((p) => ({ ...p, businessName: e.target.value }));
                setSavedNotice(null);
              }}
              className={inputClass}
            />
          </Field>
          <Field label="Periode Payroll Default">
            <select
              className={inputClass}
              value={prefs.defaultPeriod}
              onChange={(e) => {
                setPrefs((p) => ({ ...p, defaultPeriod: e.target.value }));
                setSavedNotice(null);
              }}
            >
              <option>Mingguan (Setiap Minggu)</option>
              <option>Bulanan</option>
              <option>Harian</option>
            </select>
          </Field>
        </div>
        <div className="flex items-center justify-between gap-gutter-sm">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Catatan: Pengaturan usaha disimpan lokal hingga fitur auth &amp; tabel workspaces diaktifkan.
          </span>
          <button
            type="button"
            onClick={savePrefs}
            className="px-gutter-lg py-2 rounded-full bg-navy text-light-on-primary font-label text-label-lg cursor-pointer shrink-0"
          >
            Simpan Profil
          </button>
        </div>
      </Card>

      {/* Peran & hak akses */}
      <Card className="flex flex-col gap-gutter-md">
        <h2 className="font-title text-title-lg text-text">Peran &amp; Hak Akses</h2>
        <div className="divide-y divide-track">
          <div className="h-14 flex items-center justify-between">
            <div>
              <p className="font-label text-label-lg text-text">Owner</p>
              <p className="font-label text-label-sm text-light-on-surface-variant">
                Semua akses, atur tarif, setujui &amp; bayar payroll
              </p>
            </div>
            <Badge tone="navy">1 pengguna</Badge>
          </div>
          <div className="h-14 flex items-center justify-between">
            <div>
              <p className="font-label text-label-lg text-text">Admin / Supervisor</p>
              <p className="font-label text-label-sm text-light-on-surface-variant">
                Buat job, verifikasi hasil QC, input atas nama pekerja
              </p>
            </div>
            <Badge tone="info">Mode demo</Badge>
          </div>
          <div className="h-14 flex items-center justify-between">
            <div>
              <p className="font-label text-label-lg text-text">Pekerja</p>
              <p className="font-label text-label-sm text-light-on-surface-variant">
                Lihat tugas, lapor hasil, cek estimasi upah &amp; slip (HP)
              </p>
            </div>
            <Badge tone="success">
              {workerCount !== null ? `${workerCount} aktif` : "Memuat..."}
            </Badge>
          </div>
        </div>
      </Card>

      {/* Notifikasi */}
      <Card className="flex flex-col gap-gutter-md">
        <h2 className="font-title text-title-lg text-text">Notifikasi &amp; Peringatan AI</h2>
        <label className="flex items-center justify-between py-gutter-xs cursor-pointer">
          <span className="font-body text-body-md text-text">
            Peringatkan jika ada setoran dobel atau jumlah tidak wajar
          </span>
          <input
            type="checkbox"
            checked={prefs.warnAnomaly}
            onChange={(e) => {
              setPrefs((p) => ({ ...p, warnAnomaly: e.target.checked }));
              setSavedNotice(null);
            }}
            className="rounded text-navy focus:ring-navy"
          />
        </label>
        <label className="flex items-center justify-between py-gutter-xs cursor-pointer">
          <span className="font-body text-body-md text-text">
            Ingatkan jadwal tutup buku payroll 1 hari sebelumnya
          </span>
          <input
            type="checkbox"
            checked={prefs.remindPayroll}
            onChange={(e) => {
              setPrefs((p) => ({ ...p, remindPayroll: e.target.checked }));
              setSavedNotice(null);
            }}
            className="rounded text-navy focus:ring-navy"
          />
        </label>
      </Card>
    </main>
  );
}
