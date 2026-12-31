"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus } from "lucide-react";
import { Badge, statusTone } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Drawer } from "@/components/ui/drawer";
import { Field, inputClass } from "@/components/ui/field";
import { apiFetch } from "@/lib/client-api";
import { formatDateId, rupiah, todayIsoJakarta } from "@/lib/format";

interface RateApi {
  id: string;
  job_name: string;
  sector: string;
  unit: string;
  default_rate: number;
  effective_date: string;
  is_active: boolean;
  status: "Aktif" | "Terjadwal" | "Nonaktif";
}

interface RatesResponse {
  data: RateApi[];
}

const SECTORS = ["Konveksi", "Agensi konten", "Kurir lokal"];

/** Halaman Master Job & Tarif — tabel tarif + drawer tambah & edit tarif. */
export default function TarifPage() {
  const [rates, setRates] = useState<RateApi[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [drawerMode, setDrawerMode] = useState<"create" | "edit" | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [jobName, setJobName] = useState("");
  const [sector, setSector] = useState(SECTORS[0]);
  const [unit, setUnit] = useState("pcs");
  const [defaultRate, setDefaultRate] = useState("");
  const [effectiveDate, setEffectiveDate] = useState(todayIsoJakarta());
  const [isActive, setIsActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadRates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<RatesResponse>("/api/job-rates");
      setRates(res.data ?? []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat data tarif.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRates();
  }, [loadRates]);

  const openDrawer = () => {
    setDrawerMode("create");
    setEditingId(null);
    setJobName("");
    setSector(SECTORS[0]);
    setUnit("pcs");
    setDefaultRate("");
    setEffectiveDate(todayIsoJakarta());
    setIsActive(true);
    setFormError(null);
  };

  const openEditDrawer = (rate: RateApi) => {
    setDrawerMode("edit");
    setEditingId(rate.id);
    setJobName(rate.job_name);
    setSector(rate.sector);
    setUnit(rate.unit);
    setDefaultRate(String(rate.default_rate));
    setEffectiveDate(rate.effective_date);
    setIsActive(rate.is_active);
    setFormError(null);
  };

  const submitRate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const trimmedName = jobName.trim();
    const trimmedUnit = unit.trim();
    const rateNumber = Number(defaultRate);
    if (!trimmedName) {
      setFormError("Jenis job wajib diisi.");
      return;
    }
    if (!trimmedUnit) {
      setFormError("Satuan wajib diisi.");
      return;
    }
    if (!Number.isFinite(rateNumber) || rateNumber <= 0) {
      setFormError("Tarif baru harus angka lebih dari 0.");
      return;
    }

    setSubmitting(true);
    try {
      if (drawerMode === "edit" && editingId) {
        await apiFetch<{ data: RateApi }>(`/api/job-rates/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify({
            job_name: trimmedName,
            sector,
            unit: trimmedUnit,
            default_rate: rateNumber,
            effective_date: effectiveDate || undefined,
            is_active: isActive,
          }),
        });
      } else {
        await apiFetch<{ data: RateApi }>("/api/job-rates", {
          method: "POST",
          body: JSON.stringify({
            job_name: trimmedName,
            sector,
            unit: trimmedUnit,
            default_rate: rateNumber,
            effective_date: effectiveDate || undefined,
          }),
        });
      }
      setDrawerMode(null);
      await loadRates();
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : drawerMode === "edit"
            ? "Gagal memperbarui tarif."
            : "Gagal menambah tarif.",
      );
    } finally {
      setSubmitting(false);
    }
  };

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
            onClick={openDrawer}
            className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-navy text-light-on-primary shadow-[0_4px_14px_rgba(37,99,235,0.22)] font-label text-label-lg cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Tambah Tarif</span>
          </button>
        </section>

        {error ? (
          <div className="rounded-md bg-red-bg text-red-text px-gutter-md py-gutter-sm font-label text-label-sm flex flex-wrap items-center justify-between gap-gutter-sm">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void loadRates()}
              className="px-gutter-md py-1 rounded-full bg-navy text-light-on-primary font-label text-label-sm cursor-pointer"
            >
              Coba Lagi
            </button>
          </div>
        ) : null}

        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-track text-light-on-surface-variant">
                  <th scope="col" className="py-gutter-sm pr-gutter-md font-label text-label-sm">Jenis Job</th>
                  <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Satuan</th>
                  <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Tarif Default</th>
                  <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Bidang</th>
                  <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Berlaku Mulai</th>
                  <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Status</th>
                  <th scope="col" className="py-gutter-sm pl-gutter-md font-label text-label-sm text-right">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-track">
                {loading && rates.length === 0
                  ? [0, 1, 2].map((i) => (
                      <tr key={i} className="h-14">
                        <td colSpan={7} className="py-gutter-md">
                          <div className="h-5 rounded bg-track animate-pulse" />
                        </td>
                      </tr>
                    ))
                  : null}

                {!loading && rates.length === 0 && !error ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-gutter-xl text-center font-body text-body-md text-light-on-surface-variant"
                    >
                      Belum ada tarif job. Tambahkan tarif pertama untuk mulai mencatat setoran.
                    </td>
                  </tr>
                ) : null}

                {rates.map((t) => (
                  <tr key={t.id} className="h-14">
                    <td className="pr-gutter-md font-label text-label-lg text-text">{t.job_name}</td>
                    <td className="px-gutter-md font-body text-body-md text-light-on-surface-variant">
                      per {t.unit}
                    </td>
                    <td className="px-gutter-md font-label text-label-lg text-text tabular-nums">
                      {rupiah(t.default_rate)}
                    </td>
                    <td className="px-gutter-md font-body text-body-md text-light-on-surface-variant">
                      {t.sector}
                    </td>
                    <td className="px-gutter-md font-body text-body-md text-light-on-surface-variant">
                      {formatDateId(t.effective_date)}
                    </td>
                    <td className="px-gutter-md">
                      <Badge tone={statusTone(t.status)}>{t.status}</Badge>
                    </td>
                    <td className="pl-gutter-md text-right">
                      <button
                        type="button"
                        onClick={() => openEditDrawer(t)}
                        className="inline-flex items-center gap-1 px-gutter-md py-1 rounded-full bg-track text-navy font-label text-label-sm hover:bg-bg cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </main>

      {/* Drawer kanan: Tambah / Edit Tarif */}
      <Drawer
        open={drawerMode !== null}
        onClose={() => setDrawerMode(null)}
        title={drawerMode === "edit" ? "Edit Tarif" : "Tambah Tarif"}
        width="sm:w-[400px]"
        footer={
          <button
            type="submit"
            form="add-rate-form"
            disabled={submitting}
            className="w-full py-2.5 rounded-full bg-navy text-light-on-primary font-label text-label-lg cursor-pointer disabled:opacity-60"
          >
            {submitting
              ? "Menyimpan..."
              : drawerMode === "edit"
                ? "Simpan Perubahan"
                : "Simpan Tarif"}
          </button>
        }
      >
        <form id="add-rate-form" className="flex flex-col gap-gutter-md" onSubmit={submitRate}>
          {formError ? (
            <div className="rounded-md bg-red-bg text-red-text px-gutter-md py-gutter-sm font-label text-label-sm">
              {formError}
            </div>
          ) : null}
          <Field label="Jenis Job">
            <input
              type="text"
              placeholder="Contoh: Jahit Kemeja Oxford"
              value={jobName}
              onChange={(e) => setJobName(e.target.value)}
              disabled={submitting}
              className={inputClass}
            />
          </Field>
          <Field label="Bidang">
            <select
              value={sector}
              onChange={(e) => setSector(e.target.value)}
              disabled={submitting}
              className={inputClass}
            >
              {SECTORS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Satuan">
            <input
              type="text"
              placeholder="pcs / konten / paket"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              disabled={submitting}
              className={inputClass}
            />
          </Field>
          <Field label="Tarif Baru (Rp)">
            <input
              type="number"
              min={1}
              step={1}
              placeholder="4000"
              value={defaultRate}
              onChange={(e) => setDefaultRate(e.target.value)}
              disabled={submitting}
              className={`${inputClass} tabular-nums`}
            />
          </Field>
          <Field label="Tanggal Berlaku">
            <input
              type="date"
              value={effectiveDate}
              onChange={(e) => setEffectiveDate(e.target.value)}
              disabled={submitting}
              className={inputClass}
            />
          </Field>
          {drawerMode === "edit" ? (
            <label className="flex items-center justify-between gap-gutter-sm rounded-md bg-bg px-gutter-md py-gutter-sm cursor-pointer">
              <span className="font-label text-label-sm text-text">Tarif aktif</span>
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                disabled={submitting}
                className="rounded text-navy focus:ring-navy"
              />
            </label>
          ) : null}
        </form>
      </Drawer>
    </>
  );
}
