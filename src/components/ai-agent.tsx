"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowRight, ArrowUp, Minus, Sparkles, Square, X } from "lucide-react";
import { apiFetch } from "@/lib/client-api";
import {
  AiProposalCard,
  type DecideResult,
  type ProposalData,
  type ProposalItem,
  type ProposalTraceStep,
} from "@/components/ai-proposal-card";

interface StageResponse {
  proposal_id: string;
  status: string;
  reasoning_trace: ProposalTraceStep[];
  anomaly_warning: string | null;
  proposed_items: ProposalItem[];
}

interface PendingResponse {
  data: ProposalData[];
}

const EXAMPLE_PROMPTS = [
  "Masukin setoran Ani 120 pcs jahit kemeja linen",
  "Catat Rina 2 konten edit video reels produk",
];

/**
 * gajiin AI Agent — tombol floating kanan bawah + panel samping (~400px)
 * sesuai frame "dashboard yg klw pencet ai" di Figma.
 * Semua perintah diproses lewat POST /api/ai/agent/stage (tidak pernah langsung
 * menulis ke job_submissions) lalu menunggu persetujuan manusia.
 */
export function AiAgent() {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);

  const [prompt, setPrompt] = useState("");
  const [staging, setStaging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [userPrompt, setUserPrompt] = useState<string | null>(null);
  const [active, setActive] = useState<ProposalData | null>(null);
  const [pending, setPending] = useState<ProposalData[]>([]);
  const [pendingLoading, setPendingLoading] = useState(false);

  const closePanel = () => {
    setOpen(false);
    setMinimized(false);
  };

  const toggleMinimize = () => setMinimized((v) => !v);

  const loadPending = useCallback(async () => {
    setPendingLoading(true);
    try {
      const res = await apiFetch<PendingResponse>("/api/ai/proposals?status=PENDING_APPROVAL&limit=10");
      setPending(res.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat antrean proposal AI.");
    } finally {
      setPendingLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPending();
    const handler = () => void loadPending();
    window.addEventListener("gajiin:hitl-updated", handler);
    return () => window.removeEventListener("gajiin:hitl-updated", handler);
  }, [loadPending]);

  useEffect(() => {
    if (open) void loadPending();
  }, [open, loadPending]);

  const submitPrompt = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = prompt.trim();
    if (!text || staging) return;

    setError(null);
    setNotice(null);
    setStaging(true);
    setUserPrompt(text);

    try {
      const res = await apiFetch<StageResponse>("/api/ai/agent/stage", {
        method: "POST",
        body: JSON.stringify({ prompt: text }),
      });
      setActive({
        id: res.proposal_id,
        raw_prompt: text,
        reasoning_trace: res.reasoning_trace,
        proposed_items: res.proposed_items,
        anomaly_warning: res.anomaly_warning,
        status: res.status,
      });
      setPrompt("");
      window.dispatchEvent(new Event("gajiin:hitl-updated"));
      await loadPending();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memproses perintah AI.");
    } finally {
      setStaging(false);
    }
  };

  const handleDecided = (result: DecideResult) => {
    setActive(null);
    setError(null);
    setNotice(result.message);
    void loadPending();
  };

  const otherPending = pending.filter((item) => item.id !== active?.id);

  return (
    <>
      {/* Trigger floating (kanan bawah) */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Tutup panel gajiin AI Agent" : "Buka panel gajiin AI Agent"}
        aria-controls="ai-agent-panel"
        aria-expanded={open}
        className="fixed bottom-6 right-6 z-40 h-14 px-5 rounded-full bg-navy text-light-on-primary shadow-[0_8px_24px_rgba(37,99,235,0.35)] inline-flex items-center gap-2 hover:scale-105 transition-transform duration-state-change cursor-pointer font-label text-label-lg"
      >
        {open ? (
          <>
            <X className="w-5 h-5" aria-hidden="true" />
            <span>Tutup AI</span>
          </>
        ) : (
          <>
            <Sparkles className="w-5 h-5" aria-hidden="true" />
            <span>AI HITL</span>
            {pending.length > 0 ? (
              <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-warning-bg text-warning-text text-[11px] font-semibold inline-flex items-center justify-center tabular-nums">
                {pending.length}
              </span>
            ) : null}
          </>
        )}
      </button>

      {/* Panel samping */}
      {open ? (
        <aside
          id="ai-agent-panel"
          aria-label="Panel gajiin AI Agent"
          className={`fixed top-0 right-0 z-50 min-h-screen max-h-screen w-full sm:w-[400px] bg-bg shadow-[0_8px_32px_rgba(15,23,42,0.18)] p-card-pad flex flex-col justify-between gap-gutter-md ${
            minimized ? "ai-minimized" : ""
          }`}
        >
          <div className="flex flex-col gap-gutter-md flex-1 min-h-0">
            <header className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="w-9 h-9 rounded-full bg-secondary text-light-on-primary inline-flex items-center justify-center">
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-title text-title-lg text-text">gajiin AI</h2>
                  <p className="font-label text-label-sm text-light-on-surface-variant">
                    Asisten payroll &amp; catatan hasil
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-gutter-xs">
                <button
                  type="button"
                  onClick={toggleMinimize}
                  aria-label={minimized ? "Besarkan panel AI" : "Perkecil panel AI"}
                  className="w-9 h-9 rounded-full bg-surface text-text inline-flex items-center justify-center hover:bg-track transition-colors duration-state-change cursor-pointer"
                >
                  {minimized ? (
                    <Square className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={closePanel}
                  aria-label="Tutup panel AI"
                  className="w-9 h-9 rounded-full bg-surface text-text inline-flex items-center justify-center hover:bg-track transition-colors duration-state-change cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </header>

            <div
              id="ai-agent-body"
              className="flex flex-col gap-gutter-md flex-1 min-h-0 overflow-y-auto pr-1"
            >
              {notice ? (
                <div className="rounded-md bg-mint-bg text-mint-text px-gutter-md py-gutter-sm font-label text-label-sm">
                  {notice}
                </div>
              ) : null}

              {userPrompt ? (
                <div className="self-end max-w-[85%] rounded-card bg-navy text-light-on-primary px-gutter-md py-gutter-sm">
                  <p className="font-body text-body-md whitespace-pre-wrap break-words">{userPrompt}</p>
                </div>
              ) : null}

              {staging ? (
                <div className="self-start rounded-card bg-surface px-gutter-md py-gutter-sm shadow-[0_4px_20px_rgba(15,23,42,0.05)]">
                  <p className="font-label text-label-sm text-light-on-surface-variant animate-pulse">
                    AI sedang membaca perintah dan menyiapkan pratinjau...
                  </p>
                </div>
              ) : null}

              {active ? (
                <AiProposalCard key={active.id} proposal={active} onDecided={handleDecided} />
              ) : null}

              {!active && !staging ? (
                <div className="bg-surface rounded-card p-card-pad shadow-[0_4px_20px_rgba(15,23,42,0.05)] flex flex-col gap-gutter-sm">
                  <p className="font-label text-label-lg text-text">Catat setoran lewat chat</p>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    AI hanya menyiapkan pratinjau. Tidak ada setoran yang masuk ke payroll sebelum kamu setujui.
                  </p>
                  <div className="flex flex-col gap-gutter-xs">
                    {EXAMPLE_PROMPTS.map((example) => (
                      <button
                        key={example}
                        type="button"
                        onClick={() => setPrompt(example)}
                        className="text-left px-gutter-md py-gutter-xs rounded-full bg-bg text-navy font-label text-label-sm hover:bg-track transition-colors duration-state-change cursor-pointer"
                      >
                        {example}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {otherPending.length > 0 ? (
                <section className="flex flex-col gap-gutter-sm">
                  <h3 className="font-label text-label-sm text-light-on-surface-variant">
                    Menunggu persetujuan ({pending.length})
                  </h3>
                  {otherPending.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActive(item);
                        setNotice(null);
                        setError(null);
                        setUserPrompt(null);
                      }}
                      className="text-left bg-surface rounded-card px-gutter-md py-gutter-sm shadow-[0_4px_20px_rgba(15,23,42,0.05)] hover:bg-track/40 transition-colors duration-state-change cursor-pointer flex flex-col gap-0.5"
                    >
                      <span className="font-label text-label-lg text-text truncate">
                        {item.proposed_items.map((p) => p.worker_name).join(", ") || "Proposal AI"}
                      </span>
                      <span className="font-label text-label-sm text-light-on-surface-variant truncate">
                        {item.raw_prompt}
                      </span>
                    </button>
                  ))}
                </section>
              ) : pendingLoading && pending.length === 0 ? (
                <p className="font-label text-label-sm text-light-on-surface-variant">Memuat antrean proposal...</p>
              ) : null}

              {error ? (
                <div className="rounded-md bg-red-bg text-red-text px-gutter-md py-gutter-sm font-label text-label-sm">
                  {error}
                </div>
              ) : null}

              <Link
                href="/hitl"
                onClick={closePanel}
                className="inline-flex items-center justify-center gap-1.5 px-gutter-md py-2 rounded-full bg-surface text-navy font-label text-label-sm shadow-[0_4px_20px_rgba(15,23,42,0.05)] hover:bg-track transition-colors"
              >
                <span>Buka Pusat HITL &amp; Audit Log</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Input perintah */}
          <form
            className="flex items-center gap-gutter-sm bg-surface rounded-full p-1.5 pl-gutter-md shadow-[0_4px_20px_rgba(15,23,42,0.05)]"
            onSubmit={submitPrompt}
          >
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ketik perintah payroll..."
              disabled={staging}
              className="flex-1 border-0 bg-transparent text-body-md text-text placeholder:text-light-on-surface-variant focus:ring-0 p-0 disabled:opacity-60"
            />
            <button
              type="submit"
              aria-label="Kirim perintah"
              disabled={staging || prompt.trim() === ""}
              className="w-9 h-9 rounded-full bg-navy text-light-on-primary inline-flex items-center justify-center hover:bg-navy-light transition-colors duration-state-change cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ArrowUp className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </aside>
      ) : null}
    </>
  );
}
