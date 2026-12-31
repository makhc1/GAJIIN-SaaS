"use client";

import { useEffect, useState } from "react";
import { FileText, Share2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Field, inputSolidClass } from "@/components/ui/field";
import { apiFetch } from "@/lib/client-api";
import { daysInMonth, formatNumber, rupiah, todayIsoJakarta } from "@/lib/format";

interface WorkerOption {
  id: string;
  name: string;
  sector: string;
  phone: string | null;
}

interface SlipRow {
  label: string;
  qty: number;
  unit: string;
  rate: number;
  subtotal: number;
}

interface SlipAdjustment {
  id: string;
  kind: "bonus" | "potongan" | "kasbon";
  amount: number;
  notes: string | null;
  period_start: string;
  period_end: string;
}

interface SlipResponse {
  worker: { id: string; name: string; sector: string };
  period_label: string;
  number: string;
  start_date: string;
  end_date: string;
  rows: SlipRow[];
  adjustments?: SlipAdjustment[];
  total_job_wage?: number;
  total_bonus?: number;
  total_potongan?: number;
  total_kasbon?: number;
  sisa_kasbon?: number;
  total: number;
}

const ADJ_LABELS: Record<"bonus" | "potongan" | "kasbon", string> = {
  bonus: "Bonus",
  potongan: "Potongan",
  kasbon: "Cicilan Kasbon",
};

/** Halaman Slip Gaji Pekerja — rincian upah, bonus, potongan, cicilan & sisa kasbon. */
export default function SlipGajiPage() {
  const currentMonth = todayIsoJakarta().slice(0, 7);
  const [workers, setWorkers] = useState<WorkerOption[]>([]);
  const [workerId, setWorkerId] = useState("");
  const [month, setMonth] = useState(currentMonth);
  const [customRange, setCustomRange] = useState<{ start: string; end: string } | null>(null);
  const [slip, setSlip] = useState<SlipResponse | null>(null);
  const [workersLoading, setWorkersLoading] = useState(true);
  const [slipLoading, setSlipLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiFetch<{ data: WorkerOption[] }>("/api/workers");
        if (cancelled) return;
        const list = res.data ?? [];
        setWorkers(list);
        const params = new URLSearchParams(window.location.search);
        const param = params.get("worker_id");
        const startParam = params.get("start_date");
        const endParam = params.get("end_date");
        if (startParam && endParam) {
          setCustomRange({ start: startParam, end: endParam });
          setMonth(startParam.slice(0, 7));
        }
        const initial = list.find((w) => w.id === param)?.id ?? list[0]?.id ?? "";
        setWorkerId(initial);
        setError(null);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Gagal memuat data pekerja.");
      } finally {
        if (!cancelled) setWorkersLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!workerId || (!month && !customRange)) {
      setSlip(null);
      return;
    }
    let cancelled = false;
    setSlipLoading(true);
    setError(null);

    let startDate: string;
    let endDate: string;
    if (customRange) {
      startDate = customRange.start;
      endDate = customRange.end;
    } else {
      const [year, monthNumber] = month.split("-").map(Number);
      startDate = `${month}-01`;
      endDate = `${month}-${String(daysInMonth(year, monthNumber)).padStart(2, "0")}`;
    }

    apiFetch<SlipResponse>(
      `/api/slip?worker_id=${encodeURIComponent(workerId)}&start_date=${startDate}&end_date=${endDate}`,
    )
      .then((res) => {
        if (!cancelled) setSlip(res);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setSlip(null);
          setError(err instanceof Error ? err.message : "Gagal memuat slip gaji.");
        }
      })
      .finally(() => {
        if (!cancelled) setSlipLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [workerId, month, customRange]);

  const selectedWorker = workers.find((w) => w.id === workerId) ?? null;

  const handlePdf = () => {
    setFeedback("Pratinjau cetak PDF disiapkan. Pilih 'Simpan sebagai PDF' pada dialog cetak.");
    window.print();
  };

  const handleWhatsApp = () => {
    if (!slip) return;
    const text = `Halo ${slip.worker.name}, berikut slip upah Anda periode ${slip.period_label}: total diterima ${rupiah(
      slip.total,
    )} (${slip.number}).`;
    const digits = (selectedWorker?.phone ?? "").replace(/\D/g, "");
    const phone = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    setFeedback(`Tautan slip gaji disiapkan untuk WhatsApp ${slip.worker.name}.`);
  };

  const adjustments = slip?.adjustments ?? [];
  const hasAnyRow = (slip?.rows.length ?? 0) > 0 || adjustments.length > 0;

  return (
    <main className="flex flex-col gap-gutter-lg pt-gutter-sm pb-gutter-lg">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-text">
            Slip Gaji Pekerja
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            {slip ? `${slip.period_label} · ${slip.worker.name}` : "Pilih pekerja dan periode upah"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={handlePdf}
            disabled={!slip}
            className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-secondary text-light-on-primary shadow-[0_4px_14px_rgba(22,163,74,0.22)] font-label text-label-lg hover:bg-secondary/90 transition-colors duration-state-change cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <FileText className="w-4 h-4" aria-hidden="true" />
            <span>Unduh PDF</span>
          </button>
          <button
            type="button"
            onClick={handleWhatsApp}
            disabled={!slip}
            className="inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-mint-bg text-mint-text font-label text-label-lg cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Share2 className="w-4 h-4" aria-hidden="true" />
            <span>Bagikan ke WhatsApp</span>
          </button>
        </div>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md max-w-xl">
        <Field label="Pekerja">
          <select
            value={workerId}
            onChange={(e) => {
              setWorkerId(e.target.value);
              setFeedback(null);
            }}
            disabled={workersLoading || workers.length === 0}
            className={inputSolidClass}
          >
            {workersLoading ? <option value="">Memuat pekerja...</option> : null}
            {!workersLoading && workers.length === 0 ? <option value="">Belum ada pekerja</option> : null}
            {workers.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} · {w.sector}
              </option>
            ))}
          </select>
        </Field>
        <Field label={customRange ? "Periode (ubah untuk bulanan)" : "Bulan Upah"}>
          <input
            type="month"
            value={month}
            onChange={(e) => {
              setCustomRange(null);
              setMonth(e.target.value);
              setFeedback(null);
            }}
            className={`${inputSolidClass} tabular-nums`}
          />
        </Field>
      </section>

      {error ? (
        <div className="rounded-md bg-red-bg text-red-text px-gutter-md py-gutter-sm font-label text-label-sm">
          {error}
        </div>
      ) : null}

      {feedback ? (
        <div className="rounded-md bg-mint-bg text-mint-text px-gutter-md py-gutter-sm font-label text-label-sm">
          {feedback}
        </div>
      ) : null}

      {/* Kartu slip */}
      <Card className="flex flex-col gap-gutter-lg">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md border-b border-track pb-gutter-md">
          <div>
            <span className="font-headline text-title-lg text-navy">Konveksi Nusantara</span>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {slip?.number ?? "Slip Upah"}
            </p>
            {slip && (slip.sisa_kasbon ?? 0) > 0 ? (
              <p className="font-label text-label-sm text-light-on-surface-variant mt-1 tabular-nums">
                Sisa saldo kasbon saat ini: <span className="text-red-text">{rupiah(slip.sisa_kasbon ?? 0)}</span>
              </p>
            ) : null}
          </div>
          <div className="bg-navy text-light-on-primary rounded-card px-gutter-lg py-gutter-md">
            <span className="font-label text-label-sm text-light-on-primary/80">Total Diterima Bersih</span>
            <p className="font-display text-display-md-mobile text-light-on-primary tabular-nums">
              {slip ? rupiah(slip.total) : "—"}
            </p>
          </div>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-track text-light-on-surface-variant">
                <th scope="col" className="py-gutter-sm pr-gutter-md font-label text-label-sm">Rincian</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Jumlah / Keterangan</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Tarif</th>
                <th scope="col" className="py-gutter-sm pl-gutter-md font-label text-label-sm text-right">
                  Subtotal
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-track">
              {slipLoading ? (
                [0, 1, 2].map((i) => (
                  <tr key={i} className="h-14">
                    <td colSpan={4} className="py-gutter-md">
                      <div className="h-5 rounded bg-track animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : slip && hasAnyRow ? (
                <>
                  {slip.rows.map((row) => (
                    <tr key={`${row.label}-${row.rate}-${row.unit}`} className="h-14">
                      <td className="pr-gutter-md font-label text-label-lg text-text">{row.label}</td>
                      <td className="px-gutter-md font-body text-body-md tabular-nums">
                        {formatNumber(row.qty)} {row.unit}
                      </td>
                      <td className="px-gutter-md font-body text-body-md tabular-nums">{rupiah(row.rate)}</td>
                      <td className="pl-gutter-md font-label text-label-lg text-right tabular-nums">
                        {rupiah(row.subtotal)}
                      </td>
                    </tr>
                  ))}
                  {adjustments.map((adj) => (
                    <tr key={adj.id} className="h-14">
                      <td className="pr-gutter-md font-label text-label-lg text-text">
                        {adj.notes || ADJ_LABELS[adj.kind]}
                      </td>
                      <td className="px-gutter-md font-body text-body-md text-light-on-surface-variant">
                        {ADJ_LABELS[adj.kind]}
                        {adj.kind === "kasbon"
                          ? ` · Sisa: ${rupiah(slip.sisa_kasbon ?? 0)}`
                          : ""}
                      </td>
                      <td className="px-gutter-md font-body text-body-md text-light-on-surface-variant">—</td>
                      <td
                        className={`pl-gutter-md font-label text-label-lg text-right tabular-nums ${
                          adj.kind === "bonus" ? "text-mint-text" : "text-red-text"
                        }`}
                      >
                        {adj.kind === "bonus" ? "+" : "-"}
                        {rupiah(adj.amount)}
                      </td>
                    </tr>
                  ))}
                </>
              ) : (
                <tr>
                  <td
                    colSpan={4}
                    className="py-gutter-xl text-center font-body text-body-md text-light-on-surface-variant"
                  >
                    {workerId
                      ? "Belum ada setoran diterima pada periode ini."
                      : "Pilih pekerja untuk melihat slip gaji."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </main>
  );
}
