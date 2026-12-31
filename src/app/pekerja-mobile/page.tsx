"use client";

import Image from "next/image";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Camera, House, Receipt, User } from "lucide-react";
import { Badge, statusTone } from "@/components/ui/badge";
import { Field, inputClass } from "@/components/ui/field";
import { MOBILE_TABS, type MobileTab } from "@/lib/data";
import { apiFetch } from "@/lib/client-api";
import { daysInMonth, formatNumber, rupiah, todayIsoJakarta } from "@/lib/format";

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

interface RateApi {
  id: string;
  job_name: string;
  sector: string;
  unit: string;
  default_rate: number;
  status: string;
}

interface SlipResponse {
  period_label: string;
  number: string;
  total: number;
  sisa_kasbon?: number;
  rows: Array<{ label: string; qty: number; unit: string; rate: number; subtotal: number }>;
  adjustments?: Array<{ id: string; kind: "bonus" | "potongan" | "kasbon"; amount: number; notes: string | null }>;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

/**
 * Tampilan mobile pekerja (max-width 390px) — terhubung ke API pekerja, tarif,
 * setoran manual (POST /api/jobs), dan slip gaji bulan berjalan (GET /api/slip).
 */
export default function PekerjaMobilePage() {
  const [tab, setTab] = useState<MobileTab>("beranda");
  const [workers, setWorkers] = useState<WorkerApi[]>([]);
  const [rates, setRates] = useState<RateApi[]>([]);
  const [workerId, setWorkerId] = useState("");
  const [slip, setSlip] = useState<SlipResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [rateId, setRateId] = useState("");
  const [qty, setQty] = useState("");
  const [workDate, setWorkDate] = useState(todayIsoJakarta());
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const loadMaster = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [workersRes, ratesRes] = await Promise.all([
        apiFetch<{ data: WorkerApi[] }>("/api/workers"),
        apiFetch<{ data: RateApi[] }>("/api/job-rates"),
      ]);
      const activeWorkers = (workersRes.data ?? []).filter((w) => w.status === "Aktif");
      const activeRates = (ratesRes.data ?? []).filter((r) => r.status === "Aktif");
      setWorkers(activeWorkers);
      setRates(activeRates);
      setWorkerId((prev) =>
        activeWorkers.some((w) => w.id === prev) ? prev : (activeWorkers[0]?.id ?? ""),
      );
      setRateId((prev) =>
        activeRates.some((r) => r.id === prev) ? prev : (activeRates[0]?.id ?? ""),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat data pekerja.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMaster();
  }, [loadMaster]);

  useEffect(() => {
    if (!workerId) {
      setSlip(null);
      return;
    }
    let cancelled = false;
    const today = todayIsoJakarta();
    const ym = today.slice(0, 7);
    const [year, month] = ym.split("-").map(Number);
    const startDate = `${ym}-01`;
    const endDate = `${ym}-${String(daysInMonth(year, month)).padStart(2, "0")}`;

    apiFetch<SlipResponse>(
      `/api/slip?worker_id=${encodeURIComponent(workerId)}&start_date=${startDate}&end_date=${endDate}`,
    )
      .then((res) => {
        if (!cancelled) setSlip(res);
      })
      .catch(() => {
        if (!cancelled) setSlip(null);
      });

    return () => {
      cancelled = true;
    };
  }, [workerId, workers]);

  const activeWorker = workers.find((w) => w.id === workerId) ?? null;
  const availableRates = activeWorker
    ? rates.filter((r) => r.sector === activeWorker.sector)
    : rates;
  const rateChoices = availableRates.length > 0 ? availableRates : rates;
  const selectedRate = rateChoices.find((r) => r.id === rateId) ?? rateChoices[0] ?? null;

  const submitReport = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback(null);
    if (!activeWorker || !selectedRate) {
      setFeedback({ kind: "error", text: "Pilih pekerja dan jenis job terlebih dahulu." });
      return;
    }
    const qtyNum = Number(qty);
    if (!Number.isInteger(qtyNum) || qtyNum <= 0) {
      setFeedback({ kind: "error", text: "Jumlah selesai harus bilangan bulat lebih dari 0." });
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch("/api/jobs", {
        method: "POST",
        body: JSON.stringify({
          worker_id: activeWorker.id,
          job_rate_id: selectedRate.id,
          submitted_qty: qtyNum,
          work_date: workDate || undefined,
        }),
      });
      setQty("");
      setFeedback({
        kind: "success",
        text: `Laporan ${qtyNum} ${selectedRate.unit} berhasil dikirim dan menunggu verifikasi QC.`,
      });
      await loadMaster();
      setTab("beranda");
    } catch (err) {
      setFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Gagal mengirim laporan hasil kerja.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen max-w-[390px] mx-auto px-gutter-md pt-gutter-md pb-24 flex flex-col gap-gutter-md">
      {/* Header atas mobile */}
      <header className="flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-xs">
          <Image
            src="/images/logo-gajiin.png"
            alt="Logo gajiin"
            width={90}
            height={36}
            className="h-[30px] w-auto"
          />
        </div>
        <button
          type="button"
          onClick={() => setTab("profil")}
          className="flex items-center gap-gutter-xs cursor-pointer"
        >
          <span className="font-label text-label-sm text-light-on-surface-variant truncate max-w-[140px]">
            {activeWorker?.name ?? (loading ? "Memuat..." : "Pekerja")}
          </span>
          <span className="w-8 h-8 rounded-full bg-navy text-light-on-primary inline-flex items-center justify-center font-label text-label-sm shrink-0">
            {activeWorker ? initials(activeWorker.name) : "?"}
          </span>
        </button>
      </header>

      {error ? (
        <div className="rounded-md bg-red-bg text-red-text px-gutter-md py-gutter-sm font-label text-label-sm">
          {error}
        </div>
      ) : null}

      {feedback && tab === "beranda" ? (
        <div
          className={`rounded-md px-gutter-md py-gutter-sm font-label text-label-sm ${
            feedback.kind === "success" ? "bg-mint-bg text-mint-text" : "bg-red-bg text-red-text"
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      {/* Tab 1: Beranda */}
      {tab === "beranda" ? (
        <main className="flex flex-col gap-gutter-md">
          <article className="bg-navy text-light-on-primary rounded-card p-card-pad shadow-[0_8px_24px_rgba(37,99,235,0.22)] flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-sm text-light-on-primary/80">
                Estimasi upah bulan ini
              </span>
              <Badge tone="success" className="px-gutter-sm py-0.5">
                {slip?.period_label ?? "Bulan ini"}
              </Badge>
            </div>
            <span className="font-display text-display-md-mobile text-light-on-primary tabular-nums">
              {slip ? rupiah(slip.total) : activeWorker ? rupiah(activeWorker.total_wage) : "—"}
            </span>
            <span className="font-label text-label-sm text-light-on-primary/75">
              {activeWorker
                ? `Output ${formatNumber(activeWorker.total_output)} · sisa kasbon ${rupiah(activeWorker.sisa_kasbon ?? 0)}`
                : "Pilih pekerja di tab Profil"}
            </span>
          </article>

          <button
            type="button"
            onClick={() => {
              setFeedback(null);
              setTab("lapor");
            }}
            className="w-full py-3.5 px-gutter-lg rounded-full bg-navy text-light-on-primary shadow-[0_4px_14px_rgba(37,99,235,0.25)] font-label text-label-lg inline-flex items-center justify-center gap-gutter-sm cursor-pointer"
          >
            <Camera className="w-5 h-5" aria-hidden="true" />
            <span>Lapor hasil kerja</span>
          </button>

          <section className="flex flex-col gap-gutter-sm">
            <h2 className="font-title text-title-lg text-text">Riwayat Setoran Terbaru</h2>
            {loading && !activeWorker ? (
              <div className="h-20 rounded-card bg-track animate-pulse" />
            ) : activeWorker && activeWorker.recent_history.length > 0 ? (
              activeWorker.recent_history.map((task) => (
                <article
                  key={task.id}
                  className="bg-surface rounded-card p-gutter-md shadow-[0_4px_20px_rgba(15,23,42,0.05)] flex flex-col gap-gutter-xs"
                >
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-label text-label-lg text-text truncate">
                      {task.job_name}
                    </span>
                    <Badge tone={statusTone(task.status)} className="px-gutter-sm py-0.5 shrink-0">
                      {task.status}
                    </Badge>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant tabular-nums">
                    {formatNumber(task.accepted_qty > 0 ? task.accepted_qty : task.submitted_qty)}{" "}
                    {task.unit} ·{" "}
                    {rupiah(
                      task.total_wage > 0
                        ? task.total_wage
                        : task.submitted_qty * task.applied_rate,
                    )}{" "}
                    · {task.date_label}
                  </p>
                </article>
              ))
            ) : (
              <p className="font-body text-body-md text-light-on-surface-variant">
                Belum ada riwayat setoran.
              </p>
            )}
          </section>
        </main>
      ) : null}

      {/* Tab 2: Lapor hasil */}
      {tab === "lapor" ? (
        <section className="flex flex-col gap-gutter-md">
          <h1 className="font-headline text-headline-lg-mobile text-text">Lapor Hasil</h1>
          <form
            onSubmit={submitReport}
            className="bg-surface rounded-card p-card-pad shadow-[0_4px_20px_rgba(15,23,42,0.05)] flex flex-col gap-gutter-md"
          >
            {feedback && feedback.kind === "error" ? (
              <div className="rounded-md bg-red-bg text-red-text px-gutter-md py-gutter-sm font-label text-label-sm">
                {feedback.text}
              </div>
            ) : null}

            <Field label="Pilih Job">
              <select
                className={inputClass}
                value={selectedRate?.id ?? ""}
                onChange={(e) => setRateId(e.target.value)}
                disabled={submitting || rateChoices.length === 0}
              >
                {rateChoices.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.job_name} ({rupiah(r.default_rate)}/{r.unit})
                  </option>
                ))}
              </select>
            </Field>
            <Field label={`Jumlah Selesai (${selectedRate?.unit ?? "unit"})`}>
              <input
                type="number"
                min={1}
                step={1}
                placeholder="65"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                disabled={submitting}
                className={`${inputClass} tabular-nums`}
              />
            </Field>
            <Field label="Tanggal Kerja">
              <input
                type="date"
                value={workDate}
                onChange={(e) => setWorkDate(e.target.value)}
                disabled={submitting}
                className={`${inputClass} tabular-nums`}
              />
            </Field>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm">Contoh Foto Bukti</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/bukti-jahit.png"
                alt="Pratinjau foto hasil kerja"
                className="w-full h-36 object-cover rounded-md"
              />
            </div>
            <button
              type="submit"
              disabled={submitting || !activeWorker || !selectedRate}
              className="w-full py-3 rounded-full bg-navy text-light-on-primary font-label text-label-lg cursor-pointer disabled:opacity-60"
            >
              {submitting ? "Mengirim..." : "Kirim Laporan"}
            </button>
          </form>
        </section>
      ) : null}

      {/* Tab 3: Slip gaji */}
      {tab === "slip" ? (
        <section className="flex flex-col gap-gutter-md">
          <h1 className="font-headline text-headline-lg-mobile text-text">Slip Gaji</h1>
          <article className="bg-surface rounded-card p-card-pad shadow-[0_4px_20px_rgba(15,23,42,0.05)] flex flex-col gap-gutter-sm">
            <div className="flex justify-between items-center gap-gutter-sm">
              <span className="font-label text-label-lg">{slip?.period_label ?? "Bulan ini"}</span>
              <Badge tone="success" className="px-gutter-sm py-0.5">
                {slip?.rows.length ? "Aktif" : "Kosong"}
              </Badge>
            </div>
            <p className="font-display text-display-md-mobile text-navy tabular-nums">
              {slip ? rupiah(slip.total) : "—"}
            </p>
            <p className="font-label text-label-sm text-light-on-surface-variant">
              {slip?.number ?? "Slip Upah"}
            </p>
            {(slip && (slip.rows.length > 0 || (slip.adjustments?.length ?? 0) > 0)) ? (
              <div className="divide-y divide-track pt-gutter-xs">
                {slip.rows.map((r) => (
                  <div key={`${r.label}-${r.rate}`} className="py-gutter-xs flex justify-between gap-gutter-sm">
                    <div className="min-w-0">
                      <p className="font-label text-label-sm text-text truncate">{r.label}</p>
                      <p className="font-label text-[11px] text-light-on-surface-variant tabular-nums">
                        {formatNumber(r.qty)} {r.unit} × {rupiah(r.rate)}
                      </p>
                    </div>
                    <span className="font-label text-label-sm text-text tabular-nums shrink-0">
                      {rupiah(r.subtotal)}
                    </span>
                  </div>
                ))}
                {(slip.adjustments ?? []).map((a) => (
                  <div key={a.id} className="py-gutter-xs flex justify-between gap-gutter-sm">
                    <div className="min-w-0">
                      <p className="font-label text-label-sm text-text truncate">
                        {a.notes || (a.kind === "bonus" ? "Bonus" : a.kind === "potongan" ? "Potongan" : "Cicilan Kasbon")}
                      </p>
                      <p className="font-label text-[11px] text-light-on-surface-variant capitalize">
                        {a.kind}
                      </p>
                    </div>
                    <span
                      className={`font-label text-label-sm tabular-nums shrink-0 ${
                        a.kind === "bonus" ? "text-mint-text" : "text-red-text"
                      }`}
                    >
                      {a.kind === "bonus" ? "+" : "-"}
                      {rupiah(a.amount)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="font-body text-body-md text-light-on-surface-variant">
                Belum ada setoran diterima pada bulan ini.
              </p>
            )}
          </article>
        </section>
      ) : null}

      {/* Tab 4: Profil */}
      {tab === "profil" ? (
        <section className="flex flex-col gap-gutter-md">
          <h1 className="font-headline text-headline-lg-mobile text-text">Profil Pekerja</h1>
          <article className="bg-surface rounded-card p-card-pad shadow-[0_4px_20px_rgba(15,23,42,0.05)] flex flex-col gap-gutter-md">
            <Field label="Ganti Akun Pekerja (Demo)">
              <select
                className={inputClass}
                value={workerId}
                onChange={(e) => setWorkerId(e.target.value)}
                disabled={workers.length === 0}
              >
                {workers.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} · {w.sector}
                  </option>
                ))}
              </select>
            </Field>
            {activeWorker ? (
              <div className="flex flex-col gap-gutter-xs">
                <p className="font-title text-title-lg">{activeWorker.name}</p>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {activeWorker.sector}
                  {activeWorker.phone ? ` · ${activeWorker.phone}` : ""}
                </p>
                <p className="font-body text-body-md text-text tabular-nums">
                  Rata-rata harian: {formatNumber(activeWorker.daily_avg_output)} / hari
                </p>
                <p className="font-body text-body-md text-text tabular-nums">
                  Sisa kasbon: {rupiah(activeWorker.sisa_kasbon ?? 0)}
                </p>
                <p className="font-body text-body-md text-text tabular-nums">
                  Total upah tercatat: {rupiah(activeWorker.total_wage)}
                </p>
              </div>
            ) : null}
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
          const Icon =
            t.id === "beranda" ? House : t.id === "lapor" ? Camera : t.id === "slip" ? Receipt : User;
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
