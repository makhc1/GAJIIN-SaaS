"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import { Badge, statusTone } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Drawer } from "@/components/ui/drawer";
import { Field, inputClass } from "@/components/ui/field";
import { apiFetch } from "@/lib/client-api";
import { downloadCsv, formatNumber, rupiah } from "@/lib/format";

interface PayrollPeriodApi {
  label: string;
  start_date: string;
  end_date: string;
  total_wage: number;
  worker_count: number;
  job_count: number;
  status: string;
  active: boolean;
}

interface PayrollAdjustmentItem {
  id: string;
  kind: "bonus" | "potongan" | "kasbon";
  amount: number;
  notes: string | null;
}

interface PayrollRowApi {
  worker_id: string;
  worker_name: string;
  upah: number;
  bonus: number;
  potongan: number;
  kasbon: number;
  sisa_kasbon: number;
  net: number;
  paid: boolean;
  adjustments: PayrollAdjustmentItem[];
}

interface PayrollResponse {
  periods: PayrollPeriodApi[];
  selected: {
    start_date: string;
    end_date: string;
    label: string;
    rows: PayrollRowApi[];
  };
}

interface PayResponse {
  updated: number;
  message: string;
}

const KIND_LABELS: Record<"bonus" | "potongan" | "kasbon", string> = {
  bonus: "Bonus",
  potongan: "Potongan",
  kasbon: "Cicilan Kasbon",
};

/** Halaman Payroll Periode — kartu periode + rincian per pekerja + kelola bonus/potongan/kasbon. */
export default function PayrollPage() {
  const [data, setData] = useState<PayrollResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [paying, setPaying] = useState<string | null>(null);

  const [adjWorkerId, setAdjWorkerId] = useState<string | null>(null);
  const [adjKind, setAdjKind] = useState<"bonus" | "potongan" | "kasbon">("bonus");
  const [adjAmount, setAdjAmount] = useState("");
  const [adjNotes, setAdjNotes] = useState("");
  const [adjError, setAdjError] = useState<string | null>(null);
  const [adjSaving, setAdjSaving] = useState(false);

  const loadPayroll = useCallback(async (startDate?: string, endDate?: string) => {
    setLoading(true);
    setError(null);
    try {
      const query =
        startDate && endDate
          ? `?start_date=${encodeURIComponent(startDate)}&end_date=${encodeURIComponent(endDate)}`
          : "";
      const res = await apiFetch<PayrollResponse>(`/api/payroll${query}`);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat data payroll.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPayroll();
  }, [loadPayroll]);

  const pay = async (workerId?: string) => {
    if (!data || paying) return;
    const { start_date, end_date } = data.selected;
    const key = workerId ?? "ALL";
    setPaying(key);
    setActionMessage(null);
    setError(null);
    try {
      const res = await apiFetch<PayResponse>("/api/payroll/pay", {
        method: "POST",
        body: JSON.stringify({
          start_date,
          end_date,
          ...(workerId ? { worker_id: workerId } : {}),
        }),
      });
      setActionMessage({ kind: "success", text: res.message });
      await loadPayroll(start_date, end_date);
    } catch (err) {
      setActionMessage({
        kind: "error",
        text: err instanceof Error ? err.message : "Gagal memproses pembayaran payroll.",
      });
    } finally {
      setPaying(null);
    }
  };

  const openAdjustDrawer = (workerId: string) => {
    setAdjWorkerId(workerId);
    setAdjKind("bonus");
    setAdjAmount("");
    setAdjNotes("");
    setAdjError(null);
  };

  const submitAdjustment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!data || !adjWorkerId) return;
    setAdjError(null);
    const amountNum = Number(adjAmount);
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      setAdjError("Nominal harus angka lebih dari 0.");
      return;
    }

    setAdjSaving(true);
    try {
      await apiFetch("/api/payroll/adjustments", {
        method: "POST",
        body: JSON.stringify({
          worker_id: adjWorkerId,
          period_start: data.selected.start_date,
          period_end: data.selected.end_date,
          kind: adjKind,
          amount: Math.round(amountNum),
          notes: adjNotes.trim() || undefined,
        }),
      });
      setAdjAmount("");
      setAdjNotes("");
      await loadPayroll(data.selected.start_date, data.selected.end_date);
    } catch (err) {
      setAdjError(err instanceof Error ? err.message : "Gagal menyimpan penyesuaian.");
    } finally {
      setAdjSaving(false);
    }
  };

  const deleteAdjustment = async (id: string) => {
    if (!data) return;
    setAdjError(null);
    setAdjSaving(true);
    try {
      await apiFetch(`/api/payroll/adjustments/${id}`, { method: "DELETE" });
      await loadPayroll(data.selected.start_date, data.selected.end_date);
    } catch (err) {
      setAdjError(err instanceof Error ? err.message : "Gagal menghapus penyesuaian.");
    } finally {
      setAdjSaving(false);
    }
  };

  const exportCsv = () => {
    if (!data) return;
    const rows: Array<Array<string | number>> = [
      ["Pekerja", "Upah Job", "Bonus", "Potongan", "Cicilan Kasbon", "Sisa Kasbon", "Upah Bersih", "Status"],
      ...data.selected.rows.map((row) => [
        row.worker_name,
        row.upah,
        row.bonus,
        row.potongan,
        row.kasbon,
        row.sisa_kasbon,
        row.net,
        row.paid ? "Dibayar" : "Belum dibayar",
      ]),
    ];
    downloadCsv(`payroll-${data.selected.start_date}_${data.selected.end_date}.csv`, rows);
  };

  const rows = data?.selected.rows ?? [];
  const allPaid = rows.length > 0 && rows.every((row) => row.paid);
  const anyBusy = paying !== null || loading;
  const firstUnpaid = rows.find((row) => !row.paid) ?? rows[0];
  const activeAdjWorker = rows.find((r) => r.worker_id === adjWorkerId) ?? null;

  return (
    <>
      <main className="flex flex-col gap-gutter-lg pt-gutter-sm pb-gutter-lg">
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-text">
              Payroll Periode
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Tutup periode, sesuaikan bonus atau cicilan kasbon, lalu setujui dan bayar
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              onClick={exportCsv}
              disabled={!data || rows.length === 0}
              className="px-gutter-lg py-gutter-sm rounded-full bg-secondary text-light-on-primary shadow-[0_4px_14px_rgba(22,163,74,0.22)] font-label text-label-lg hover:bg-secondary/90 transition-colors duration-state-change cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              Ekspor Daftar Transfer
            </button>
            <button
              type="button"
              onClick={() => void pay()}
              disabled={!data || anyBusy || allPaid || rows.length === 0}
              className="px-gutter-lg py-gutter-sm rounded-full bg-navy text-light-on-primary shadow-[0_4px_14px_rgba(37,99,235,0.22)] font-label text-label-lg cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {paying === "ALL" ? "Memproses..." : "Setujui & Bayar Semua"}
            </button>
          </div>
        </section>

        {error ? (
          <div className="rounded-md bg-red-bg text-red-text px-gutter-md py-gutter-sm font-label text-label-sm flex flex-wrap items-center justify-between gap-gutter-sm">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void loadPayroll(data?.selected.start_date, data?.selected.end_date)}
              className="px-gutter-md py-1 rounded-full bg-navy text-light-on-primary font-label text-label-sm cursor-pointer"
            >
              Coba Lagi
            </button>
          </div>
        ) : null}

        {actionMessage ? (
          <div
            className={`rounded-md px-gutter-md py-gutter-sm font-label text-label-sm ${
              actionMessage.kind === "success"
                ? "bg-mint-bg text-mint-text"
                : "bg-red-bg text-red-text"
            }`}
          >
            {actionMessage.text}
          </div>
        ) : null}

        {/* Daftar periode */}
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-gutter-lg">
          {!data && loading
            ? [0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="bg-surface rounded-card p-card-pad shadow-[0_4px_20px_rgba(15,23,42,0.05)] flex flex-col gap-gutter-sm"
                >
                  <div className="h-4 w-2/3 rounded bg-track animate-pulse" />
                  <div className="h-9 w-4/5 rounded bg-track animate-pulse" />
                  <div className="h-4 w-1/2 rounded bg-track animate-pulse" />
                </div>
              ))
            : null}

          {data?.periods.map((p) => {
            const selectPeriod = () => {
              if (loading) return;
              if (data.selected.start_date === p.start_date && data.selected.end_date === p.end_date) return;
              setActionMessage(null);
              void loadPayroll(p.start_date, p.end_date);
            };
            return (
              <Card
                key={`${p.start_date}-${p.end_date}`}
                variant={p.active ? "navy" : "elevated"}
                role="button"
                tabIndex={0}
                aria-pressed={p.active}
                onClick={selectPeriod}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    selectPeriod();
                  }
                }}
                className={`flex flex-col gap-gutter-xs cursor-pointer text-left transition-shadow ${
                  p.active ? "" : "hover:shadow-[0_8px_24px_rgba(15,23,42,0.09)]"
                } ${loading ? "opacity-70" : ""}`}
              >
                <div className="flex justify-between items-center gap-gutter-sm">
                  <span
                    className={`font-label text-label-sm ${
                      p.active ? "text-light-on-primary/80" : "text-light-on-surface-variant"
                    }`}
                  >
                    {p.label}
                  </span>
                  <Badge tone={statusTone(p.status)} className="px-gutter-sm py-0.5">
                    {p.status}
                  </Badge>
                </div>
                <span
                  className={`font-display text-display-md-mobile md:text-display-md tabular-nums ${
                    p.active ? "text-light-on-primary" : "text-text"
                  }`}
                >
                  {rupiah(p.total_wage)}
                </span>
                <span
                  className={`font-label text-label-sm ${
                    p.active ? "text-light-on-primary/75" : "text-light-on-surface-variant"
                  }`}
                >
                  {formatNumber(p.worker_count)} pekerja · {formatNumber(p.job_count)} job
                </span>
              </Card>
            );
          })}
        </section>

        {/* Detail per pekerja */}
        <Card className="flex flex-col gap-gutter-md">
          <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-lg text-text">
              Rincian Per Pekerja — Periode {data?.selected.label ?? "..."}
            </h2>
            <Link
              href={
                firstUnpaid && data
                  ? `/slip-gaji?worker_id=${firstUnpaid.worker_id}&start_date=${data.selected.start_date}&end_date=${data.selected.end_date}`
                  : "/slip-gaji"
              }
              className="px-gutter-md py-gutter-xs rounded-full bg-track text-navy font-label text-label-sm"
            >
              Lihat Slip Gaji
            </Link>
          </header>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-track text-light-on-surface-variant">
                  <th scope="col" className="py-gutter-sm pr-gutter-md font-label text-label-sm">Pekerja</th>
                  <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Upah Job</th>
                  <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Bonus</th>
                  <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Potongan</th>
                  <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Cicilan Kasbon</th>
                  <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Upah Bersih</th>
                  <th scope="col" className="py-gutter-sm pl-gutter-md font-label text-label-sm text-right">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-track">
                {!data && loading
                  ? [0, 1, 2].map((i) => (
                      <tr key={i} className="h-14">
                        <td colSpan={7} className="py-gutter-md">
                          <div className="h-5 rounded bg-track animate-pulse" />
                        </td>
                      </tr>
                    ))
                  : null}

                {data && rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-gutter-xl text-center font-body text-body-md text-light-on-surface-variant"
                    >
                      Belum ada data upah pada periode ini.
                    </td>
                  </tr>
                ) : null}

                {data
                  ? rows.map((row) => (
                      <tr key={row.worker_id} className="h-14">
                        <td className="pr-gutter-md font-label text-label-lg text-text">
                          <div>{row.worker_name}</div>
                          {row.sisa_kasbon > 0 ? (
                            <div className="font-label text-[11px] text-light-on-surface-variant tabular-nums">
                              Sisa kasbon: {rupiah(row.sisa_kasbon)}
                            </div>
                          ) : null}
                        </td>
                        <td className="px-gutter-md font-body text-body-md tabular-nums">{rupiah(row.upah)}</td>
                        <td
                          className={`px-gutter-md font-body text-body-md tabular-nums ${
                            row.bonus > 0 ? "text-mint-text" : "text-light-on-surface-variant"
                          }`}
                        >
                          {row.bonus > 0 ? `+${rupiah(row.bonus)}` : rupiah(0)}
                        </td>
                        <td
                          className={`px-gutter-md font-body text-body-md tabular-nums ${
                            row.potongan > 0 ? "text-red-text" : "text-light-on-surface-variant"
                          }`}
                        >
                          {row.potongan > 0 ? `-${rupiah(row.potongan)}` : rupiah(0)}
                        </td>
                        <td
                          className={`px-gutter-md font-body text-body-md tabular-nums ${
                            row.kasbon > 0 ? "text-red-text" : "text-light-on-surface-variant"
                          }`}
                        >
                          {row.kasbon > 0 ? `-${rupiah(row.kasbon)}` : rupiah(0)}
                        </td>
                        <td className="px-gutter-md font-label text-label-lg text-text tabular-nums">
                          {rupiah(row.net)}
                        </td>
                        <td className="pl-gutter-md text-right">
                          <div className="inline-flex items-center gap-gutter-xs">
                            <button
                              type="button"
                              onClick={() => openAdjustDrawer(row.worker_id)}
                              className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full bg-track text-navy font-label text-label-sm hover:bg-bg cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Atur</span>
                            </button>
                            {row.paid ? (
                              <Badge tone="success">Dibayar</Badge>
                            ) : (
                              <button
                                type="button"
                                onClick={() => void pay(row.worker_id)}
                                disabled={anyBusy}
                                className="px-gutter-md py-1 rounded-full bg-navy text-light-on-primary font-label text-label-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                              >
                                {paying === row.worker_id ? "Memproses..." : "Bayar"}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  : null}
              </tbody>
            </table>
          </div>
        </Card>
      </main>

      {/* Drawer kanan: Kelola Bonus / Potongan / Cicilan Kasbon */}
      <Drawer
        open={activeAdjWorker !== null}
        onClose={() => setAdjWorkerId(null)}
        title={activeAdjWorker ? `Penyesuaian: ${activeAdjWorker.worker_name}` : "Penyesuaian Payroll"}
        width="sm:w-[420px]"
        footer={
          <button
            type="submit"
            form="payroll-adj-form"
            disabled={adjSaving}
            className="w-full py-2.5 rounded-full bg-navy text-light-on-primary font-label text-label-lg cursor-pointer disabled:opacity-60"
          >
            {adjSaving ? "Menyimpan..." : "Simpan Penyesuaian"}
          </button>
        }
      >
        {activeAdjWorker && data ? (
          <div className="flex flex-col gap-gutter-md">
            <div className="rounded-md bg-bg p-gutter-md flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Periode {data.selected.label}
              </span>
              <div className="flex justify-between font-label text-label-lg">
                <span>Sisa Kasbon Pekerja</span>
                <span className="text-navy tabular-nums">{rupiah(activeAdjWorker.sisa_kasbon)}</span>
              </div>
              <div className="flex justify-between font-label text-label-sm text-light-on-surface-variant">
                <span>Upah Bersih Saat Ini</span>
                <span className="text-text tabular-nums">{rupiah(activeAdjWorker.net)}</span>
              </div>
            </div>

            {activeAdjWorker.adjustments.length > 0 ? (
              <div className="flex flex-col gap-gutter-xs">
                <h3 className="font-label text-label-sm text-light-on-surface-variant">
                  Rincian Penyesuaian Periode Ini
                </h3>
                <div className="divide-y divide-track rounded-md bg-bg px-gutter-md">
                  {activeAdjWorker.adjustments.map((adj) => (
                    <div key={adj.id} className="py-gutter-sm flex items-center justify-between gap-gutter-sm">
                      <div className="min-w-0">
                        <p className="font-label text-label-sm text-text">{KIND_LABELS[adj.kind]}</p>
                        {adj.notes ? (
                          <p className="font-label text-[11px] text-light-on-surface-variant truncate">
                            {adj.notes}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-gutter-xs shrink-0">
                        <span
                          className={`font-label text-label-sm tabular-nums ${
                            adj.kind === "bonus" ? "text-mint-text" : "text-red-text"
                          }`}
                        >
                          {adj.kind === "bonus" ? "+" : "-"}
                          {rupiah(adj.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => void deleteAdjustment(adj.id)}
                          disabled={adjSaving}
                          aria-label="Hapus penyesuaian"
                          className="w-7 h-7 rounded-full hover:bg-red-bg text-red-text inline-flex items-center justify-center cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <form id="payroll-adj-form" onSubmit={submitAdjustment} className="flex flex-col gap-gutter-md">
              {adjError ? (
                <div className="rounded-md bg-red-bg text-red-text px-gutter-md py-gutter-sm font-label text-label-sm">
                  {adjError}
                </div>
              ) : null}

              <Field label="Jenis Penyesuaian">
                <select
                  value={adjKind}
                  onChange={(e) => setAdjKind(e.target.value as "bonus" | "potongan" | "kasbon")}
                  disabled={adjSaving}
                  className={inputClass}
                >
                  <option value="bonus">Bonus (+)</option>
                  <option value="potongan">Potongan (-)</option>
                  <option value="kasbon">
                    Cicilan Kasbon (-) · Sisa {rupiah(activeAdjWorker.sisa_kasbon)}
                  </option>
                </select>
              </Field>

              <Field label="Nominal (Rp)">
                <input
                  type="number"
                  min={1}
                  step={1}
                  placeholder="50000"
                  value={adjAmount}
                  onChange={(e) => setAdjAmount(e.target.value)}
                  disabled={adjSaving}
                  className={`${inputClass} tabular-nums`}
                />
              </Field>

              <Field label="Catatan (opsional)">
                <input
                  type="text"
                  placeholder={
                    adjKind === "bonus"
                      ? "Contoh: Bonus target mingguan"
                      : adjKind === "potongan"
                        ? "Contoh: Potongan keterlambatan"
                        : "Contoh: Cicilan kasbon mingguan"
                  }
                  value={adjNotes}
                  onChange={(e) => setAdjNotes(e.target.value)}
                  disabled={adjSaving}
                  className={inputClass}
                />
              </Field>
            </form>
          </div>
        ) : null}
      </Drawer>
    </>
  );
}
