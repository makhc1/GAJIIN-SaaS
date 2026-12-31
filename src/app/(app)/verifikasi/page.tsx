"use client";

import { useCallback, useEffect, useState } from "react";
import { CircleCheckBig } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Field, inputSolidClass } from "@/components/ui/field";
import { AiProposalCard, type DecideResult, type ProposalData } from "@/components/ai-proposal-card";
import { apiFetch } from "@/lib/client-api";
import { formatNumber, rupiah } from "@/lib/format";

interface VerifItem {
  id: string;
  worker_id: string;
  worker_name: string;
  job_name: string;
  sector: string;
  submitted_qty: number;
  accepted_qty: number;
  unit: string;
  applied_rate: number;
  total_wage: number;
  work_date: string;
  date_label: string;
}

type Decision = "ACCEPT_ALL" | "ACCEPT_PARTIAL" | "REJECT";

interface VerifResponse {
  data: VerifItem[];
}

interface DecideVerifResponse {
  data: unknown;
  message: string;
}

interface ProposalListResponse {
  data: ProposalData[];
}

/** Halaman Verifikasi Setoran — antrean QC + proposal AI HITL. */
export default function VerifikasiPage() {
  const [queue, setQueue] = useState<VerifItem[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [qtyInput, setQtyInput] = useState("");
  const [note, setNote] = useState("");
  const [banner, setBanner] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState<Decision | null>(null);
  const [loading, setLoading] = useState(true);
  const [queueError, setQueueError] = useState<string | null>(null);

  const [proposals, setProposals] = useState<ProposalData[]>([]);
  const [proposalNotice, setProposalNotice] = useState<string | null>(null);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<VerifResponse>("/api/verifications");
      const rows = res.data ?? [];
      setQueue(rows);
      setQueueError(null);
      setSelectedId((prev) => {
        if (rows.some((row) => row.id === prev)) return prev;
        return rows[0]?.id ?? "";
      });
    } catch (err) {
      setQueueError(err instanceof Error ? err.message : "Gagal mengambil antrean verifikasi.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadProposals = useCallback(async () => {
    try {
      const res = await apiFetch<ProposalListResponse>("/api/ai/proposals?status=PENDING_APPROVAL&limit=10");
      setProposals(res.data ?? []);
    } catch {
      // Proposal AI opsional di halaman ini; error ditampilkan lewat panel AI Agent.
    }
  }, []);

  useEffect(() => {
    void loadQueue();
    void loadProposals();
  }, [loadQueue, loadProposals]);

  useEffect(() => {
    const current = queue.find((item) => item.id === selectedId);
    if (current) setQtyInput(String(current.submitted_qty));
  }, [selectedId, queue]);

  const selected = queue.find((v) => v.id === selectedId) ?? queue[0] ?? null;
  const menunggu = queue.length;

  const decide = async (decision: Decision) => {
    if (!selected || busy) return;
    setBanner(null);

    let acceptedQty: number | undefined;
    if (decision === "ACCEPT_PARTIAL") {
      acceptedQty = Number(qtyInput);
      if (!Number.isInteger(acceptedQty) || acceptedQty < 0 || acceptedQty > selected.submitted_qty) {
        setBanner({
          kind: "error",
          text: `Jumlah diterima harus bilangan bulat 0 sampai ${selected.submitted_qty} ${selected.unit}.`,
        });
        return;
      }
    }

    setBusy(decision);
    try {
      const res = await apiFetch<DecideVerifResponse>(`/api/verifications/${selected.id}`, {
        method: "PATCH",
        body: JSON.stringify({ decision, accepted_qty: acceptedQty, notes: note.trim() || undefined }),
      });
      setBanner({ kind: "success", text: res.message });
      await loadQueue();
    } catch (err) {
      setBanner({
        kind: "error",
        text: err instanceof Error ? err.message : "Gagal menyimpan hasil verifikasi.",
      });
    } finally {
      setBusy(null);
    }
  };

  const handleProposalDecided = (result: DecideResult) => {
    setProposalNotice(result.message);
    void loadProposals();
  };

  const anyBusy = busy !== null;

  return (
    <main className="flex flex-col gap-gutter-lg pt-gutter-sm pb-gutter-lg">
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-text">
            Verifikasi Setoran
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Tinjau bukti kerja sebelum jumlah diterima masuk ke perhitungan payroll
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <span className="px-gutter-md py-gutter-xs rounded-full bg-surface shadow-[0_4px_20px_rgba(15,23,42,0.05)] font-label text-label-sm text-navy">
            {menunggu} setoran menunggu QC
          </span>
          {proposals.length > 0 ? (
            <span className="px-gutter-md py-gutter-xs rounded-full bg-warning-bg font-label text-label-sm text-warning-text">
              {proposals.length} proposal AI menunggu
            </span>
          ) : null}
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Antrean setoran (5 kolom) */}
        <div className="lg:col-span-5 flex flex-col gap-gutter-md">
          {loading && queue.length === 0
            ? [0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="bg-surface rounded-card p-card-pad shadow-[0_4px_20px_rgba(15,23,42,0.05)] flex flex-col gap-gutter-sm"
                >
                  <div className="h-5 w-2/3 rounded bg-track animate-pulse" />
                  <div className="h-4 w-full rounded bg-track animate-pulse" />
                </div>
              ))
            : null}

          {queueError && !loading ? (
            <div className="bg-surface rounded-card p-card-pad shadow-[0_4px_20px_rgba(15,23,42,0.05)] flex flex-col gap-gutter-sm">
              <p className="font-body text-body-md text-red-text">{queueError}</p>
              <button
                type="button"
                onClick={() => void loadQueue()}
                className="self-start px-gutter-md py-1 rounded-full bg-navy text-light-on-primary font-label text-label-sm cursor-pointer"
              >
                Coba Lagi
              </button>
            </div>
          ) : null}

          {!loading && !queueError && queue.length === 0 ? (
            <div className="bg-surface rounded-card p-card-pad shadow-[0_4px_20px_rgba(15,23,42,0.05)] flex flex-col items-center text-center gap-gutter-sm py-gutter-lg">
              <span className="w-12 h-12 rounded-full bg-mint-bg text-mint-text inline-flex items-center justify-center">
                <CircleCheckBig className="w-6 h-6" aria-hidden="true" />
              </span>
              <h2 className="font-title text-title-lg text-text">Semua setoran sudah diverifikasi</h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Belum ada setoran baru berstatus Dikirim yang menunggu QC.
              </p>
            </div>
          ) : null}

          {queue.map((item) => {
            const isSelected = item.id === selectedId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedId(item.id);
                  setBanner(null);
                }}
                className={`bg-surface rounded-card p-card-pad shadow-[0_4px_20px_rgba(15,23,42,0.05)] text-left flex flex-col gap-gutter-sm cursor-pointer ${
                  isSelected ? "ring-2 ring-navy" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-label text-label-lg text-text">
                    {item.worker_name} · {item.job_name}
                  </span>
                  <Badge tone="warning">Menunggu</Badge>
                </div>
                <p className="font-body text-body-md text-light-on-surface-variant tabular-nums">
                  Lapor {formatNumber(item.submitted_qty)} {item.unit} × {rupiah(item.applied_rate)} ={" "}
                  {rupiah(item.submitted_qty * item.applied_rate)}
                </p>
                <p className="font-label text-label-sm text-light-on-surface-variant">
                  {item.date_label} · {item.sector}
                </p>
              </button>
            );
          })}
        </div>

        {/* Pratinjau bukti & aksi (7 kolom) */}
        {selected ? (
          <Card className="lg:col-span-7 flex flex-col gap-gutter-lg">
            <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div>
                <h2 className="font-title text-title-lg text-text">
                  Pratinjau Bukti: {selected.worker_name}
                </h2>
                <p className="font-label text-label-sm text-light-on-surface-variant">
                  {selected.date_label} · {selected.job_name}
                </p>
              </div>
              <span className="font-title text-title-lg text-navy tabular-nums">
                {formatNumber(selected.submitted_qty)} {selected.unit}
              </span>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/bukti-jahit.png"
                alt={`Foto bukti kerja ${selected.job_name}`}
                className="w-full h-56 object-cover rounded-md"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/bukti-paket.png"
                alt="Foto bukti pengiriman paket"
                className="w-full h-56 object-cover rounded-md opacity-80"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md bg-bg rounded-md p-gutter-md">
              <Field label="Jumlah Diterima (untuk Terima Sebagian)">
                <input
                  id="qc-accept"
                  type="number"
                  min={0}
                  max={selected.submitted_qty}
                  step={1}
                  value={qtyInput}
                  onChange={(e) => setQtyInput(e.target.value)}
                  disabled={anyBusy}
                  className={`${inputSolidClass} tabular-nums`}
                />
              </Field>
              <Field label="Catatan / Alasan Penolakan">
                <input
                  id="qc-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Contoh: 5 pcs jahitan kerah perlu dirapikan"
                  disabled={anyBusy}
                  className={inputSolidClass}
                />
              </Field>
            </div>

            {banner ? (
              <div
                className={`rounded-md px-gutter-md py-gutter-sm font-label text-label-sm ${
                  banner.kind === "success"
                    ? "bg-mint-bg text-mint-text"
                    : "bg-red-bg text-red-text"
                }`}
              >
                {banner.text}
              </div>
            ) : null}

            <footer className="flex flex-wrap items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => void decide("ACCEPT_ALL")}
                disabled={anyBusy}
                className="px-gutter-lg py-2.5 rounded-full bg-navy text-light-on-primary font-label text-label-lg hover:bg-navy-light cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {busy === "ACCEPT_ALL"
                  ? "Memproses..."
                  : `Terima Semua (${formatNumber(selected.submitted_qty)})`}
              </button>
              <button
                type="button"
                onClick={() => void decide("ACCEPT_PARTIAL")}
                disabled={anyBusy}
                className="px-gutter-lg py-2.5 rounded-full bg-mint-bg text-mint-text font-label text-label-lg cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {busy === "ACCEPT_PARTIAL"
                  ? "Memproses..."
                  : `Terima Sebagian (${qtyInput === "" ? "0" : qtyInput})`}
              </button>
              <button
                type="button"
                onClick={() => void decide("REJECT")}
                disabled={anyBusy}
                className="px-gutter-lg py-2.5 rounded-full bg-red-bg text-red-text font-label text-label-lg cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {busy === "REJECT" ? "Memproses..." : "Tolak"}
              </button>
            </footer>
          </Card>
        ) : (
          <Card className="lg:col-span-7 flex flex-col gap-gutter-sm">
            <h2 className="font-title text-title-lg text-text">Pratinjau Bukti</h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Pilih setoran di antrean untuk melihat bukti dan menentukan jumlah yang diterima.
            </p>
          </Card>
        )}
      </section>

      {/* Proposal AI HITL */}
      <section className="flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-title text-title-lg text-text">Proposal AI Menunggu Persetujuan</h2>
            <p className="font-label text-label-sm text-light-on-surface-variant">
              AI tidak pernah menulis langsung ke payroll — setiap setoran wajib disetujui manusia.
            </p>
          </div>
          <Badge tone={proposals.length > 0 ? "warning" : "success"}>
            {proposals.length} menunggu
          </Badge>
        </div>

        {proposalNotice ? (
          <div className="rounded-md bg-mint-bg text-mint-text px-gutter-md py-gutter-sm font-label text-label-sm">
            {proposalNotice}
          </div>
        ) : null}

        {proposals.length === 0 ? (
          <div className="bg-surface rounded-card p-card-pad shadow-[0_4px_20px_rgba(15,23,42,0.05)]">
            <p className="font-body text-body-md text-light-on-surface-variant">
              Tidak ada proposal AI yang menunggu persetujuan saat ini.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-gutter-lg items-start">
            {proposals.map((proposal) => (
              <AiProposalCard
                key={proposal.id}
                proposal={proposal}
                onDecided={handleProposalDecided}
                className="shadow-[0_4px_20px_rgba(15,23,42,0.05)]"
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
