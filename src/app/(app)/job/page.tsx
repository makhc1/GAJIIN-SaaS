"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertTriangle, Briefcase, Plus } from "lucide-react";
import { Badge, statusTone } from "@/components/ui/badge";
import { Drawer } from "@/components/ui/drawer";
import { Field, inputClass } from "@/components/ui/field";
import { apiFetch } from "@/lib/client-api";
import { formatDateId, formatNumber, rupiah, todayIsoJakarta } from "@/lib/format";

type JobStatusFilter =
  | "all"
  | "Dikirim"
  | "Diverifikasi"
  | "Diverifikasi HITL"
  | "Masuk payroll"
  | "Dibayar"
  | "Ditolak QC";
type JobViewState = "normal" | "loading" | "empty" | "error";

interface JobApiRow {
  id: string;
  work_date: string;
  date_label: string;
  job_name: string;
  sector: string;
  worker_name: string;
  submitted_qty: number;
  accepted_qty: number;
  unit: string;
  applied_rate: number;
  total_wage: number;
  status: string;
}

interface JobsResponse {
  data: JobApiRow[];
  pagination: {
    current_page: number;
    per_page: number;
    total_items: number;
    total_pages: number;
    has_prev: boolean;
    has_next: boolean;
  };
}

interface WorkerOption {
  id: string;
  name: string;
  sector: string;
  status: string;
}

interface RateOption {
  id: string;
  job_name: string;
  sector: string;
  unit: string;
  default_rate: number;
  status: string;
}

const STATUS_FILTERS: { key: JobStatusFilter; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "Dikirim", label: "Dikirim" },
  { key: "Diverifikasi", label: "Diverifikasi" },
  { key: "Diverifikasi HITL", label: "HITL AI" },
  { key: "Masuk payroll", label: "Masuk payroll" },
  { key: "Dibayar", label: "Dibayar" },
  { key: "Ditolak QC", label: "Ditolak QC" },
];

/**
 * Halaman Daftar Job — data dari GET /api/jobs (server-side pagination + filter status),
 * drawer Detail & Bukti dan form Buat Job (POST /api/jobs).
 */
export default function JobPage() {
  const [statusFilter, setStatusFilter] = useState<JobStatusFilter>("all");
  const [page, setPage] = useState(1);
  const [preview, setPreview] = useState<JobViewState>("normal");
  const [reloadKey, setReloadKey] = useState(0);

  const [jobs, setJobs] = useState<JobApiRow[]>([]);
  const [pagination, setPagination] = useState<JobsResponse["pagination"] | null>(null);
  const [allTotal, setAllTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [drawer, setDrawer] = useState<"detail" | "create" | null>(null);
  const [selectedJob, setSelectedJob] = useState<JobApiRow | null>(null);

  const [workers, setWorkers] = useState<WorkerOption[]>([]);
  const [rates, setRates] = useState<RateOption[]>([]);
  const [masterLoading, setMasterLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [workerId, setWorkerId] = useState("");
  const [rateId, setRateId] = useState("");
  const [qty, setQty] = useState("");
  const [workDate, setWorkDate] = useState(todayIsoJakarta());

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    const currentQuery = `/api/jobs?page=${page}&limit=10&status=${encodeURIComponent(statusFilter)}`;
    const allQuery = "/api/jobs?page=1&limit=10&status=all";

    Promise.all([
      apiFetch<JobsResponse>(currentQuery),
      statusFilter === "all" ? Promise.resolve(null) : apiFetch<JobsResponse>(allQuery),
    ])
      .then(([res, allRes]) => {
        if (cancelled) return;
        setJobs(res.data ?? []);
        setPagination(res.pagination);
        setAllTotal(allRes ? allRes.pagination.total_items : res.pagination.total_items);
        if (res.pagination.total_pages > 0 && page > res.pagination.total_pages) {
          setPage(res.pagination.total_pages);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setJobs([]);
        setPagination(null);
        setError(err instanceof Error ? err.message : "Gagal memuat daftar job.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [statusFilter, page, reloadKey]);

  const effectiveState: JobViewState =
    preview !== "normal"
      ? preview
      : loading
        ? "loading"
        : error
          ? "error"
          : jobs.length === 0
            ? "empty"
            : "normal";

  const closeDrawer = () => setDrawer(null);

  const openCreateDrawer = async () => {
    setDrawer("create");
    setFormError(null);
    setWorkerId("");
    setRateId("");
    setQty("");
    setWorkDate(todayIsoJakarta());
    setMasterLoading(true);
    try {
      const [workersRes, ratesRes] = await Promise.all([
        apiFetch<{ data: WorkerOption[] }>("/api/workers"),
        apiFetch<{ data: RateOption[] }>("/api/job-rates"),
      ]);
      setWorkers((workersRes.data ?? []).filter((w) => w.status === "Aktif"));
      setRates((ratesRes.data ?? []).filter((r) => r.status === "Aktif"));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Gagal memuat data pekerja atau tarif.");
    } finally {
      setMasterLoading(false);
    }
  };

  const submitCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const qtyNumber = Number(qty);
    if (!workerId || !rateId) {
      setFormError("Pilih pekerja dan jenis job terlebih dahulu.");
      return;
    }
    if (!Number.isInteger(qtyNumber) || qtyNumber <= 0) {
      setFormError("Jumlah harus bilangan bulat lebih dari 0.");
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch<{ data: JobApiRow }>("/api/jobs", {
        method: "POST",
        body: JSON.stringify({
          worker_id: workerId,
          job_rate_id: rateId,
          submitted_qty: qtyNumber,
          work_date: workDate || undefined,
        }),
      });
      setDrawer(null);
      setStatusFilter("all");
      setPage(1);
      setReloadKey((v) => v + 1);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Gagal membuat job baru.");
    } finally {
      setSubmitting(false);
    }
  };

  const selectedRate = rates.find((r) => r.id === rateId);
  const qtyPreview =
    selectedRate && Number.isInteger(Number(qty)) && Number(qty) > 0
      ? Number(qty) * Number(selectedRate.default_rate)
      : 0;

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
              onClick={() => void openCreateDrawer()}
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
            {STATUS_FILTERS.map((f) => {
              const active = statusFilter === f.key;
              const label =
                f.key === "all" && allTotal !== null ? `Semua (${formatNumber(allTotal)})` : f.label;
              return (
                <button
                  key={f.key}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => {
                    setStatusFilter(f.key);
                    setPage(1);
                  }}
                  className={`px-gutter-md py-1.5 rounded-full font-label text-label-sm cursor-pointer ${
                    active
                      ? "bg-navy text-light-on-primary"
                      : "text-light-on-surface-variant hover:text-text"
                  }`}
                >
                  {label}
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
                onClick={() => setPreview(s.key)}
                className={`px-gutter-sm py-1 rounded-full font-label text-label-sm cursor-pointer ${
                  preview === s.key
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
        <section className="bg-surface rounded-card p-card-pad shadow-[0_4px_20px_rgba(15,23,42,0.05)] flex flex-col gap-gutter-md">
          {effectiveState === "normal" ? (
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
                  {jobs.map((row) => (
                    <tr key={row.id} className="h-14 hover:bg-bg/60 transition-colors duration-state-change">
                      <td className="pr-gutter-md font-label text-label-lg text-text">
                        <div>{row.job_name}</div>
                        <div className="font-body text-label-sm text-light-on-surface-variant">
                          {row.sector} · {row.date_label}
                        </div>
                      </td>
                      <td className="px-gutter-md font-body text-body-md text-text">{row.worker_name}</td>
                      <td className="px-gutter-md font-body text-body-md text-text tabular-nums">
                        {row.submitted_qty} {row.unit}
                        {row.accepted_qty > 0 && row.accepted_qty !== row.submitted_qty ? (
                          <span className="block text-label-sm text-light-on-surface-variant">
                            {row.accepted_qty} diterima
                          </span>
                        ) : null}
                      </td>
                      <td className="px-gutter-md font-body text-body-md text-light-on-surface-variant tabular-nums">
                        {rupiah(row.applied_rate)}
                      </td>
                      <td className="px-gutter-md font-label text-label-lg text-text tabular-nums">
                        {rupiah(row.total_wage > 0 ? row.total_wage : row.submitted_qty * row.applied_rate)}
                      </td>
                      <td className="px-gutter-md">
                        <Badge tone={statusTone(row.status)}>{row.status}</Badge>
                      </td>
                      <td className="pl-gutter-md text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedJob(row);
                            setDrawer("detail");
                          }}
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
          {effectiveState === "loading" ? (
            <div className="flex flex-col gap-gutter-md py-gutter-lg">
              <div className="h-12 rounded-md bg-track animate-pulse" />
              <div className="h-12 rounded-md bg-track animate-pulse" />
              <div className="h-12 rounded-md bg-track animate-pulse" />
            </div>
          ) : null}

          {/* State kosong */}
          {effectiveState === "empty" ? (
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
                onClick={() => void openCreateDrawer()}
                className="mt-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-navy text-light-on-primary font-label text-label-lg cursor-pointer"
              >
                Buat Job Pertama
              </button>
            </div>
          ) : null}

          {/* State error */}
          {effectiveState === "error" ? (
            <div className="py-gutter-xl flex flex-col items-center text-center gap-gutter-sm">
              <span className="w-12 h-12 rounded-full bg-red-bg text-red-text inline-flex items-center justify-center">
                <AlertTriangle className="w-6 h-6" aria-hidden="true" />
              </span>
              <h2 className="font-title text-title-lg text-text">Gagal memuat daftar job</h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {error ?? "Koneksi terputus sementara. Coba muat ulang data."}
              </p>
              <button
                type="button"
                onClick={() => {
                  setPreview("normal");
                  setReloadKey((v) => v + 1);
                }}
                className="mt-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-navy text-light-on-primary font-label text-label-lg cursor-pointer"
              >
                Coba Lagi
              </button>
            </div>
          ) : null}

          {/* Pagination */}
          {effectiveState === "normal" && pagination ? (
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-t border-track pt-gutter-md">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Menampilkan {jobs.length} dari {formatNumber(pagination.total_items)} job · Halaman{" "}
                {pagination.current_page} dari {Math.max(1, pagination.total_pages)}
              </span>
              <div className="flex items-center gap-gutter-sm">
                <button
                  type="button"
                  disabled={!pagination.has_prev}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-gutter-md py-1 rounded-full bg-track text-navy font-label text-label-sm disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  disabled={!pagination.has_next}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-gutter-md py-1 rounded-full bg-track text-navy font-label text-label-sm disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  Berikutnya
                </button>
              </div>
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
          drawer === "create" ? (
            <>
              <button
                type="submit"
                form="job-create-form"
                disabled={submitting || masterLoading}
                className="flex-1 py-2.5 px-gutter-lg rounded-full bg-navy text-light-on-primary font-label text-label-lg cursor-pointer disabled:opacity-60"
              >
                {submitting ? "Menyimpan..." : "Buat Job"}
              </button>
              <button
                type="button"
                onClick={closeDrawer}
                className="py-2.5 px-gutter-lg rounded-full bg-secondary text-light-on-primary font-label text-label-lg hover:bg-secondary/90 transition-colors duration-state-change cursor-pointer"
              >
                Batal
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={closeDrawer}
              className="flex-1 py-2.5 px-gutter-lg rounded-full bg-navy text-light-on-primary font-label text-label-lg cursor-pointer"
            >
              Tutup
            </button>
          )
        }
      >
        {drawer === "detail" ? (
          selectedJob ? (
            <div className="flex flex-col gap-gutter-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/bukti-jahit.png"
                alt={`Bukti kerja ${selectedJob.job_name}`}
                className="w-full h-48 object-cover rounded-md"
              />
              <div className="rounded-md bg-bg p-gutter-md flex flex-col gap-gutter-xs">
                <div className="flex justify-between gap-gutter-sm">
                  <span className="text-label-sm text-light-on-surface-variant">Job</span>
                  <span className="font-label text-label-lg text-text text-right">{selectedJob.job_name}</span>
                </div>
                <div className="flex justify-between gap-gutter-sm">
                  <span className="text-label-sm text-light-on-surface-variant">Pekerja</span>
                  <span className="font-label text-label-lg text-text">{selectedJob.worker_name}</span>
                </div>
                <div className="flex justify-between gap-gutter-sm">
                  <span className="text-label-sm text-light-on-surface-variant">Tanggal Kerja</span>
                  <span className="font-label text-label-lg text-text">
                    {selectedJob.work_date ? formatDateId(selectedJob.work_date) : selectedJob.date_label}
                  </span>
                </div>
                <div className="flex justify-between gap-gutter-sm">
                  <span className="text-label-sm text-light-on-surface-variant">Setoran / Diterima QC</span>
                  <span className="font-label text-label-lg text-text tabular-nums">
                    {selectedJob.submitted_qty} / {selectedJob.accepted_qty} {selectedJob.unit}
                  </span>
                </div>
                <div className="flex justify-between gap-gutter-sm">
                  <span className="text-label-sm text-light-on-surface-variant">Tarif</span>
                  <span className="font-label text-label-lg text-text tabular-nums">
                    {rupiah(selectedJob.applied_rate)} / {selectedJob.unit}
                  </span>
                </div>
                <div className="flex justify-between gap-gutter-sm">
                  <span className="text-label-sm text-light-on-surface-variant">Upah Bersih</span>
                  <span className="font-label text-label-lg text-mint-text tabular-nums">
                    {rupiah(
                      selectedJob.total_wage > 0
                        ? selectedJob.total_wage
                        : selectedJob.submitted_qty * selectedJob.applied_rate,
                    )}
                  </span>
                </div>
                <div className="flex justify-between gap-gutter-sm items-center">
                  <span className="text-label-sm text-light-on-surface-variant">Status</span>
                  <Badge tone={statusTone(selectedJob.status)}>{selectedJob.status}</Badge>
                </div>
              </div>
            </div>
          ) : (
            <p className="font-body text-body-md text-light-on-surface-variant">
              Pilih salah satu job untuk melihat detail dan bukti kerja.
            </p>
          )
        ) : (
          <form id="job-create-form" className="flex flex-col gap-gutter-md" onSubmit={submitCreate}>
            {formError ? (
              <div className="rounded-md bg-red-bg text-red-text px-gutter-md py-gutter-sm font-label text-label-sm">
                {formError}
              </div>
            ) : null}

            <Field label="Pekerja">
              <select
                className={inputClass}
                value={workerId}
                onChange={(e) => setWorkerId(e.target.value)}
                disabled={masterLoading || submitting}
              >
                <option value="">{masterLoading ? "Memuat pekerja..." : "Pilih pekerja"}</option>
                {workers.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} · {w.sector}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Jenis Job">
              <select
                className={inputClass}
                value={rateId}
                onChange={(e) => setRateId(e.target.value)}
                disabled={masterLoading || submitting}
              >
                <option value="">{masterLoading ? "Memuat tarif..." : "Pilih jenis job"}</option>
                {rates.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.job_name} · {rupiah(r.default_rate)}/{r.unit}
                  </option>
                ))}
              </select>
            </Field>

            <div className="grid grid-cols-2 gap-gutter-md">
              <Field label="Target Jumlah">
                <input
                  type="number"
                  min={1}
                  step={1}
                  placeholder="100"
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                  className={`${inputClass} tabular-nums`}
                  disabled={submitting}
                />
              </Field>
              <Field label="Tanggal Kerja">
                <input
                  type="date"
                  value={workDate}
                  onChange={(e) => setWorkDate(e.target.value)}
                  className={`${inputClass} tabular-nums`}
                  disabled={submitting}
                />
              </Field>
            </div>

            {qtyPreview > 0 ? (
              <p className="font-label text-label-sm text-light-on-surface-variant">
                Estimasi upah setelah QC: <span className="text-text">{rupiah(qtyPreview)}</span>
              </p>
            ) : null}

            <div className="rounded-md bg-bg p-gutter-md font-label text-label-sm text-light-on-surface-variant">
              Job baru masuk dengan status <span className="text-navy">Dikirim</span> dan menunggu verifikasi QC
              sebelum dihitung ke payroll.
            </div>
          </form>
        )}
      </Drawer>
    </>
  );
}
