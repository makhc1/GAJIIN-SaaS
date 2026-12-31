"use client";

import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import { apiFetch } from "@/lib/client-api";
import { formatNumber, rupiah } from "@/lib/format";

export interface ProposalItem {
  worker_id: string;
  worker_name: string;
  job_name: string;
  job_rate_id: string;
  sector: string;
  qty: number;
  unit: string;
  rate: number;
  subtotal: number;
  work_date?: string;
}

export interface ProposalTraceStep {
  tool: string;
  status: string;
  detail: string;
}

export interface ProposalData {
  id: string;
  raw_prompt: string;
  reasoning_trace: ProposalTraceStep[] | null;
  proposed_items: ProposalItem[];
  anomaly_warning: string | null;
  status: string;
  decided_at?: string | null;
  created_at?: string;
}

export interface DecideResult {
  decision: "APPROVE" | "EDIT_APPROVE" | "REJECT";
  message: string;
  status: string;
}

type Decision = DecideResult["decision"];

interface DecideResponse {
  proposal_id?: string;
  status?: string;
  action?: string;
  created_submissions?: unknown[];
}

/**
 * Kartu pratinjau proposal AI + aksi HITL (Setujui / Ubah / Tolak).
 * Memanggil POST /api/ai/proposals/[id]/decide; tidak pernah menulis langsung ke job_submissions.
 */
export function AiProposalCard({
  proposal,
  onDecided,
  className = "",
}: {
  proposal: ProposalData;
  onDecided?: (result: DecideResult) => void;
  className?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [qtys, setQtys] = useState<string[]>(() => proposal.proposed_items.map((item) => String(item.qty)));
  const [busy, setBusy] = useState<Decision | null>(null);
  const [error, setError] = useState<string | null>(null);

  const items = proposal.proposed_items ?? [];

  const resetEdit = () => {
    setQtys(items.map((item) => String(item.qty)));
    setEditing(false);
    setError(null);
  };

  const decide = async (decision: Decision) => {
    setError(null);

    let revisedItems: Array<{ worker_id: string; qty: number; job_name: string }> | undefined;
    if (decision === "EDIT_APPROVE") {
      const parsed: number[] = [];
      for (let i = 0; i < items.length; i++) {
        const value = Number(qtys[i]);
        if (!Number.isInteger(value) || value <= 0) {
          setError("Semua jumlah harus bilangan bulat lebih dari 0.");
          return;
        }
        parsed.push(value);
      }
      revisedItems = items.map((item, index) => ({
        worker_id: item.worker_id,
        qty: parsed[index],
        job_name: item.job_name,
      }));
    }

    setBusy(decision);
    try {
      const response = await apiFetch<DecideResponse>(`/api/ai/proposals/${proposal.id}/decide`, {
        method: "POST",
        body: JSON.stringify({
          decision,
          actor_name: "Owner",
          revised_items: revisedItems,
          notes: decision === "REJECT" ? "Ditolak saat peninjauan manusia." : undefined,
        }),
      });

      const created = Array.isArray(response.created_submissions) ? response.created_submissions.length : items.length;
      const message =
        decision === "REJECT"
          ? "Proposal ditolak. Tidak ada setoran yang dibuat."
          : decision === "EDIT_APPROVE"
            ? `${created} setoran disetujui dengan perubahan dan masuk antrean payroll.`
            : `${created} setoran disetujui dan masuk antrean payroll.`;

      onDecided?.({ decision, message, status: response.status ?? "APPROVED" });
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("gajiin:hitl-updated"));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memproses keputusan proposal.");
    } finally {
      setBusy(null);
    }
  };

  const anyBusy = busy !== null;

  return (
    <article
      className={`bg-surface rounded-card p-card-pad shadow-[0_4px_20px_rgba(15,23,42,0.05)] flex flex-col gap-gutter-md ${className}`}
    >
      <header className="flex items-center justify-between gap-gutter-sm">
        <h3 className="font-label text-label-lg text-text">Pratinjau Catatan Hasil</h3>
        <span className="px-gutter-sm py-0.5 rounded-full bg-mint-bg text-mint-text font-label text-label-sm">
          AI
        </span>
      </header>

      {proposal.raw_prompt ? (
        <p className="font-label text-label-sm text-light-on-surface-variant">
          Perintah: &ldquo;{proposal.raw_prompt}&rdquo;
        </p>
      ) : null}

      {proposal.anomaly_warning ? (
        <div className="rounded-md bg-warning-bg text-warning-text px-gutter-md py-gutter-sm flex items-start gap-gutter-xs">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <p className="font-label text-label-sm">{proposal.anomaly_warning}</p>
        </div>
      ) : null}

      <div className="flex flex-col divide-y divide-track">
        {items.map((item, index) => (
          <div
            key={`${proposal.id}-${item.worker_id}-${item.job_name}-${index}`}
            className="flex items-center justify-between gap-gutter-sm py-gutter-xs"
          >
            <div className="min-w-0">
              <p className="font-label text-label-lg text-text truncate">{item.worker_name}</p>
              <p className="font-label text-label-sm text-light-on-surface-variant truncate">
                {item.job_name}
                {item.work_date ? ` · ${item.work_date}` : ""}
              </p>
            </div>

            {editing ? (
              <div className="flex flex-col items-end gap-1 shrink-0">
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={qtys[index] ?? ""}
                  onChange={(e) => {
                    const next = e.target.value;
                    setQtys((prev) => prev.map((value, i) => (i === index ? next : value)));
                  }}
                  aria-label={`Jumlah ${item.worker_name}`}
                  disabled={anyBusy}
                  className="w-24 rounded-md border-track bg-bg/60 px-gutter-sm py-1 text-body-md text-text focus:border-navy focus:ring-navy tabular-nums"
                />
                <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                  {item.unit} · {rupiah(item.rate)}/{item.unit}
                </span>
              </div>
            ) : (
              <span className="font-label text-label-lg text-text tabular-nums text-right shrink-0">
                {formatNumber(item.qty)} {item.unit} · {rupiah(item.qty * item.rate)}
              </span>
            )}
          </div>
        ))}
      </div>

      {proposal.reasoning_trace && proposal.reasoning_trace.length > 0 ? (
        <details open className="rounded-md bg-bg p-gutter-sm">
          <summary className="font-label text-label-sm text-light-on-surface-variant cursor-pointer">
            Alasan AI ({proposal.reasoning_trace.length} langkah)
          </summary>
          <ul className="mt-gutter-xs flex flex-col gap-gutter-xs">
            {proposal.reasoning_trace.map((step, index) => (
              <li key={`${step.tool}-${index}`} className="font-label text-label-sm">
                <span className={step.status === "warn" ? "text-warning-text" : "text-mint-text"}>
                  {step.tool}
                </span>
                <span className="text-light-on-surface-variant"> — {step.detail}</span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      {error ? (
        <div className="rounded-md bg-red-bg text-red-text px-gutter-md py-gutter-sm font-label text-label-sm">
          {error}
        </div>
      ) : null}

      <footer className="flex flex-wrap items-center gap-gutter-sm">
        {editing ? (
          <>
            <button
              type="button"
              disabled={anyBusy}
              onClick={() => void decide("EDIT_APPROVE")}
              className="flex-1 py-gutter-sm px-gutter-md rounded-full bg-navy text-light-on-primary font-label text-label-lg hover:bg-navy-light transition-colors duration-state-change cursor-pointer disabled:opacity-60"
            >
              {busy === "EDIT_APPROVE" ? "Memproses..." : "Setujui Perubahan"}
            </button>
            <button
              type="button"
              disabled={anyBusy}
              onClick={resetEdit}
              className="py-gutter-sm px-gutter-md rounded-full bg-bg text-light-on-surface-variant font-label text-label-lg hover:text-text transition-colors duration-state-change cursor-pointer disabled:opacity-60"
            >
              Batal Ubah
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={anyBusy}
              onClick={() => void decide("APPROVE")}
              className="flex-1 py-gutter-sm px-gutter-md rounded-full bg-navy text-light-on-primary font-label text-label-lg hover:bg-navy-light transition-colors duration-state-change cursor-pointer disabled:opacity-60"
            >
              {busy === "APPROVE" ? "Memproses..." : "Setujui"}
            </button>
            <button
              type="button"
              disabled={anyBusy}
              onClick={() => {
                setError(null);
                setEditing(true);
              }}
              className="py-gutter-sm px-gutter-md rounded-full bg-secondary text-light-on-primary font-label text-label-lg hover:bg-secondary/90 transition-colors duration-state-change cursor-pointer disabled:opacity-60"
            >
              Ubah
            </button>
            <button
              type="button"
              disabled={anyBusy}
              onClick={() => void decide("REJECT")}
              className="py-gutter-sm px-gutter-md rounded-full bg-bg text-light-on-surface-variant font-label text-label-lg hover:text-text transition-colors duration-state-change cursor-pointer disabled:opacity-60"
            >
              {busy === "REJECT" ? "Memproses..." : "Batal"}
            </button>
          </>
        )}
      </footer>
    </article>
  );
}
