"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Pencil, UserPlus, Wallet } from "lucide-react";
import { Badge, statusTone } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Drawer } from "@/components/ui/drawer";
import { Field, inputClass } from "@/components/ui/field";
import { apiFetch } from "@/lib/client-api";
import { formatNumber, rupiah } from "@/lib/format";

interface WorkerHistory {
  id: string;
  job_name: string;
  work_date: string;
  date_label: string;
  accepted_qty: number;
  submitted_qty: number;
  unit: string;
  applied_rate: number;
  total_wage: number;
  status: string;
}

interface WorkerApi {
  id: string;
  name: string;
  sector: string;
  phone: string | null;
  daily_avg_output: number;
  status: string;
  total_output: number;
  total_wage: number;
  sisa_kasbon?: number;
  recent_history: WorkerHistory[];
}

interface KasbonHistoryItem {
  id: string;
  entry_type: "pinjaman" | "cicilan";
  amount: number;
  notes: string | null;
  entry_date: string;
  date_label: string;
}

interface WorkersResponse {
  data: WorkerApi[];
}

const SECTORS = ["Konveksi", "Agensi konten", "Kurir lokal"];
const STATUSES = ["Aktif", "Cuti", "Nonaktif"] as const;

/** Halaman Pekerja — daftar pekerja + detail profil + drawer tambah & ubah pekerja. */
export default function PekerjaPage() {
  const [workers, setWorkers] = useState<WorkerApi[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [drawerMode, setDrawerMode] = useState<"create" | "edit" | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [sector, setSector] = useState(SECTORS[0]);
  const [dailyAvg, setDailyAvg] = useState("100");
  const [workerStatus, setWorkerStatus] = useState<string>("Aktif");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [kasbonOpen, setKasbonOpen] = useState(false);
  const [kasbonType, setKasbonType] = useState<"pinjaman" | "cicilan">("pinjaman");
  const [kasbonAmount, setKasbonAmount] = useState("");
  const [kasbonNotes, setKasbonNotes] = useState("");
  const [kasbonError, setKasbonError] = useState<string | null>(null);
  const [kasbonSaving, setKasbonSaving] = useState(false);
  const [kasbonHistory, setKasbonHistory] = useState<KasbonHistoryItem[]>([]);

  const loadWorkers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<WorkersResponse>("/api/workers");
      const rows = res.data ?? [];
      setWorkers(rows);
      setError(null);
      setSelectedId((prev) => {
        if (rows.some((w) => w.id === prev)) return prev;
        return rows[0]?.id ?? "";
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat data pekerja.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkers();
  }, [loadWorkers]);

  const selected = workers.find((w) => w.id === selectedId) ?? workers[0] ?? null;
  const aktifCount = workers.filter((w) => w.status === "Aktif").length;

  const openInvite = () => {
    setDrawerMode("create");
    setEditingId(null);
    setName("");
    setPhone("");
    setSector(SECTORS[0]);
    setDailyAvg("100");
    setWorkerStatus("Aktif");
    setFormError(null);
  };

  const openKasbon = async (worker: WorkerApi) => {
    setKasbonOpen(true);
    setKasbonType("pinjaman");
    setKasbonAmount("");
    setKasbonNotes("");
    setKasbonError(null);
    try {
      const res = await apiFetch<{ data: KasbonHistoryItem[] }>(
        `/api/kasbon?worker_id=${encodeURIComponent(worker.id)}`,
      );
      setKasbonHistory(res.data ?? []);
    } catch {
      setKasbonHistory([]);
    }
  };

  const submitKasbon = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected) return;
    setKasbonError(null);
    const amountNum = Number(kasbonAmount);
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      setKasbonError("Nominal harus angka lebih dari 0.");
      return;
    }

    setKasbonSaving(true);
    try {
      await apiFetch("/api/kasbon", {
        method: "POST",
        body: JSON.stringify({
          worker_id: selected.id,
          entry_type: kasbonType,
          amount: Math.round(amountNum),
          notes: kasbonNotes.trim() || undefined,
        }),
      });
      setKasbonAmount("");
      setKasbonNotes("");
      const res = await apiFetch<{ data: KasbonHistoryItem[] }>(
        `/api/kasbon?worker_id=${encodeURIComponent(selected.id)}`,
      );
      setKasbonHistory(res.data ?? []);
      await loadWorkers();
    } catch (err) {
      setKasbonError(err instanceof Error ? err.message : "Gagal mencatat kasbon.");
    } finally {
      setKasbonSaving(false);
    }
  };

  const openEdit = (worker: WorkerApi) => {
    setDrawerMode("edit");
    setEditingId(worker.id);
    setName(worker.name);
    setPhone(worker.phone ?? "");
    setSector(worker.sector);
    setDailyAvg(String(worker.daily_avg_output || 100));
    setWorkerStatus(worker.status);
    setFormError(null);
  };

  const submitWorker = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError("Nama pekerja wajib diisi.");
      return;
    }
    const avgNumber = Number(dailyAvg);
    if (!Number.isFinite(avgNumber) || avgNumber <= 0) {
      setFormError("Rata-rata output harian harus angka lebih dari 0.");
      return;
    }

    setSubmitting(true);
    try {
      if (drawerMode === "edit" && editingId) {
        await apiFetch<{ data: WorkerApi }>(`/api/workers/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify({
            name: trimmedName,
            phone: phone.trim() || null,
            sector,
            daily_avg_output: avgNumber,
            status: workerStatus,
          }),
        });
      } else {
        const res = await apiFetch<{ data: WorkerApi }>("/api/workers", {
          method: "POST",
          body: JSON.stringify({
            name: trimmedName,
            phone: phone.trim() || undefined,
            sector,
            daily_avg_output: avgNumber,
          }),
        });
        if (res.data?.id) setSelectedId(res.data.id);
      }
      setDrawerMode(null);
      await loadWorkers();
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : drawerMode === "edit"
            ? "Gagal memperbarui pekerja."
            : "Gagal menambah pekerja.",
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
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-text">Pekerja</h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {aktifCount} pekerja aktif · Pantau riwayat job dan total penghasilan
            </p>
          </div>
          <button
            type="button"
            onClick={openInvite}
            className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-navy text-light-on-primary shadow-[0_4px_14px_rgba(37,99,235,0.22)] font-label text-label-lg hover:bg-navy-light cursor-pointer"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            <span>Tambah Pekerja</span>
          </button>
        </section>

        {error ? (
          <div className="rounded-md bg-red-bg text-red-text px-gutter-md py-gutter-sm font-label text-label-sm flex flex-wrap items-center justify-between gap-gutter-sm">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void loadWorkers()}
              className="px-gutter-md py-1 rounded-full bg-navy text-light-on-primary font-label text-label-sm cursor-pointer"
            >
              Coba Lagi
            </button>
          </div>
        ) : null}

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
                    <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Sisa Kasbon</th>
                    <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Total Periode</th>
                    <th scope="col" className="py-gutter-sm pl-gutter-md font-label text-label-sm">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-track">
                  {loading && workers.length === 0
                    ? [0, 1, 2, 3].map((i) => (
                        <tr key={i} className="h-14">
                          <td colSpan={5} className="py-gutter-md">
                            <div className="h-5 rounded bg-track animate-pulse" />
                          </td>
                        </tr>
                      ))
                    : null}

                  {!loading && workers.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-gutter-xl text-center font-body text-body-md text-light-on-surface-variant"
                      >
                        Belum ada pekerja. Tambahkan pekerja pertama untuk mulai mencatat setoran.
                      </td>
                    </tr>
                  ) : null}

                  {workers.map((worker) => {
                    const isSelected = worker.id === selected?.id;
                    return (
                      <tr
                        key={worker.id}
                        onClick={() => setSelectedId(worker.id)}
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
                          {worker.sector}
                        </td>
                        <td className="px-gutter-md font-body text-body-md tabular-nums">
                          <span className={(worker.sisa_kasbon ?? 0) > 0 ? "text-red-text" : "text-light-on-surface-variant"}>
                            {rupiah(worker.sisa_kasbon ?? 0)}
                          </span>
                        </td>
                        <td className="px-gutter-md font-label text-label-lg text-text tabular-nums">
                          {rupiah(worker.total_wage)}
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
            {selected ? (
              <>
                <header className="flex items-start justify-between gap-gutter-sm">
                  <div>
                    <h2 className="font-title text-title-lg text-text">{selected.name}</h2>
                    <p className="font-label text-label-sm text-light-on-surface-variant">
                      {selected.sector}
                      {selected.phone ? ` · ${selected.phone}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-gutter-xs">
                    <Badge tone="success">Avg {formatNumber(selected.daily_avg_output)}/hari</Badge>
                    <button
                      type="button"
                      onClick={() => openEdit(selected)}
                      aria-label={`Edit ${selected.name}`}
                      className="w-8 h-8 rounded-full bg-track text-navy inline-flex items-center justify-center hover:bg-bg cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </header>

                <div className="grid grid-cols-2 gap-gutter-md">
                  <div className="rounded-md bg-navy text-light-on-primary p-gutter-md">
                    <span className="font-label text-label-sm text-light-on-primary/80">Total Penghasilan</span>
                    <p className="font-title text-title-lg tabular-nums mt-1">{rupiah(selected.total_wage)}</p>
                  </div>
                  <div className="rounded-md bg-bg p-gutter-md flex flex-col justify-between gap-1">
                    <div>
                      <span className="font-label text-label-sm text-light-on-surface-variant">Sisa Kasbon</span>
                      <p
                        className={`font-title text-title-lg tabular-nums mt-1 ${
                          (selected.sisa_kasbon ?? 0) > 0 ? "text-red-text" : "text-text"
                        }`}
                      >
                        {rupiah(selected.sisa_kasbon ?? 0)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void openKasbon(selected)}
                      className="self-start inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-surface text-navy font-label text-[11px] hover:bg-track cursor-pointer"
                    >
                      <Wallet className="w-3 h-3" aria-hidden="true" />
                      <span>Kelola Kasbon</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-gutter-sm">
                  <h3 className="font-label text-label-lg text-text">Riwayat Job Terbaru</h3>
                  {selected.recent_history.length === 0 ? (
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      Belum ada riwayat job untuk pekerja ini.
                    </p>
                  ) : (
                    <div className="divide-y divide-track">
                      {selected.recent_history.map((h, index) => (
                        <div key={h.id} className="py-gutter-sm flex items-center justify-between gap-gutter-sm">
                          <div className="min-w-0">
                            <p className="font-label text-label-lg text-text truncate">{h.job_name}</p>
                            <p className="font-label text-label-sm text-light-on-surface-variant">
                              {formatNumber(h.accepted_qty)} {h.unit} × {rupiah(h.applied_rate)} · {h.date_label} ·{" "}
                              {h.status}
                            </p>
                          </div>
                          <span
                            className={`font-label text-label-lg tabular-nums shrink-0 ${
                              index === 0 && h.total_wage > 0 ? "text-mint-text" : "text-text"
                            }`}
                          >
                            {rupiah(h.total_wage)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <h2 className="font-title text-title-lg text-text">Detail Pekerja</h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Pilih pekerja dari daftar untuk melihat profil dan riwayat job terbaru.
                </p>
              </>
            )}
          </Card>
        </section>
      </main>

      {/* Drawer kanan: Tambah / Edit Pekerja */}
      <Drawer
        open={drawerMode !== null}
        onClose={() => setDrawerMode(null)}
        title={drawerMode === "edit" ? "Edit Data Pekerja" : "Tambah Pekerja Baru"}
        width="sm:w-[400px]"
        footer={
          <button
            type="submit"
            form="add-worker-form"
            disabled={submitting}
            className="w-full py-2.5 rounded-full bg-navy text-light-on-primary font-label text-label-lg cursor-pointer disabled:opacity-60"
          >
            {submitting
              ? "Menyimpan..."
              : drawerMode === "edit"
                ? "Simpan Perubahan"
                : "Simpan Pekerja"}
          </button>
        }
      >
        <form id="add-worker-form" className="flex flex-col gap-gutter-md" onSubmit={submitWorker}>
          {formError ? (
            <div className="rounded-md bg-red-bg text-red-text px-gutter-md py-gutter-sm font-label text-label-sm">
              {formError}
            </div>
          ) : null}
          <Field label="Nama Lengkap">
            <input
              type="text"
              placeholder="Sari Wulandari"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={submitting}
              className={inputClass}
            />
          </Field>
          <Field label="Nomor WhatsApp">
            <input
              type="tel"
              placeholder="0813-xxxx-xxxx"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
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
          <Field label="Rata-rata Output Harian">
            <input
              type="number"
              min={1}
              step={1}
              value={dailyAvg}
              onChange={(e) => setDailyAvg(e.target.value)}
              disabled={submitting}
              className={`${inputClass} tabular-nums`}
            />
          </Field>
          {drawerMode === "edit" ? (
            <Field label="Status">
              <select
                value={workerStatus}
                onChange={(e) => setWorkerStatus(e.target.value)}
                disabled={submitting}
                className={inputClass}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </Field>
          ) : null}
        </form>
      </Drawer>

      {/* Drawer kanan: Kelola Kasbon Pekerja */}
      <Drawer
        open={kasbonOpen && selected !== null}
        onClose={() => setKasbonOpen(false)}
        title={selected ? `Kasbon: ${selected.name}` : "Kelola Kasbon"}
        width="sm:w-[400px]"
        footer={
          <button
            type="submit"
            form="kasbon-form"
            disabled={kasbonSaving}
            className="w-full py-2.5 rounded-full bg-navy text-light-on-primary font-label text-label-lg cursor-pointer disabled:opacity-60"
          >
            {kasbonSaving ? "Menyimpan..." : "Simpan Kasbon"}
          </button>
        }
      >
        {selected ? (
          <div className="flex flex-col gap-gutter-md">
            <div className="rounded-md bg-bg p-gutter-md flex justify-between items-center">
              <span className="font-label text-label-sm text-light-on-surface-variant">Sisa Kasbon</span>
              <span className="font-title text-title-lg text-red-text tabular-nums">
                {rupiah(selected.sisa_kasbon ?? 0)}
              </span>
            </div>

            <form id="kasbon-form" onSubmit={submitKasbon} className="flex flex-col gap-gutter-md">
              {kasbonError ? (
                <div className="rounded-md bg-red-bg text-red-text px-gutter-md py-gutter-sm font-label text-label-sm">
                  {kasbonError}
                </div>
              ) : null}
              <Field label="Jenis Transaksi">
                <select
                  value={kasbonType}
                  onChange={(e) => setKasbonType(e.target.value as "pinjaman" | "cicilan")}
                  disabled={kasbonSaving}
                  className={inputClass}
                >
                  <option value="pinjaman">Tambah Pinjaman (+)</option>
                  <option value="cicilan">Bayar Cicilan Manual (-)</option>
                </select>
              </Field>
              <Field label="Nominal (Rp)">
                <input
                  type="number"
                  min={1}
                  step={1}
                  placeholder="100000"
                  value={kasbonAmount}
                  onChange={(e) => setKasbonAmount(e.target.value)}
                  disabled={kasbonSaving}
                  className={`${inputClass} tabular-nums`}
                />
              </Field>
              <Field label="Catatan">
                <input
                  type="text"
                  placeholder="Contoh: Kasbon kebutuhan keluarga"
                  value={kasbonNotes}
                  onChange={(e) => setKasbonNotes(e.target.value)}
                  disabled={kasbonSaving}
                  className={inputClass}
                />
              </Field>
            </form>

            {kasbonHistory.length > 0 ? (
              <div className="flex flex-col gap-gutter-xs">
                <h3 className="font-label text-label-sm text-light-on-surface-variant">Riwayat Kasbon</h3>
                <div className="divide-y divide-track rounded-md bg-bg px-gutter-md">
                  {kasbonHistory.slice(0, 8).map((item) => (
                    <div key={item.id} className="py-gutter-sm flex justify-between gap-gutter-sm">
                      <div className="min-w-0">
                        <p className="font-label text-label-sm text-text capitalize">{item.entry_type}</p>
                        <p className="font-label text-[11px] text-light-on-surface-variant truncate">
                          {item.date_label}
                          {item.notes ? ` · ${item.notes}` : ""}
                        </p>
                      </div>
                      <span
                        className={`font-label text-label-sm tabular-nums shrink-0 ${
                          item.entry_type === "pinjaman" ? "text-red-text" : "text-mint-text"
                        }`}
                      >
                        {item.entry_type === "pinjaman" ? "+" : "-"}
                        {rupiah(item.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </Drawer>
    </>
  );
}
