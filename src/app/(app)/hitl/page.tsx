"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldAlert, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { AiProposalCard, type DecideResult, type ProposalData, type ProposalItem } from "@/components/ai-proposal-card";
import { apiFetch } from "@/lib/client-api";
import { formatNumber } from "@/lib/format";

interface ProposalsResponse {
  data: ProposalData[];
}

interface AuditLogRow {
  id: string;
  proposal_id: string;
  action: "APPROVE" | "EDIT_APPROVE" | "REJECT";
  actor_name: string;
  raw_prompt: string;
  final_status: string;
  before_payload: { status?: string; proposed_items?: ProposalItem[] } | null;
  after_payload: { status?: string; approved_items?: ProposalItem[]; created_submission_ids?: string[] } | null;
  notes: string | null;
  created_at: string;
}

interface AuditLogsResponse {
  data: AuditLogRow[];
}

const DEMO_PROMPTS = [
  {
    label: "Normal · Ani 120 pcs",
    prompt: "Catat setoran Ani 120 pcs jahit kemeja linen",
    tone: "info" as const,
  },
  {
    label: "Anomali · Rina 950 pcs",
    prompt: "Masukin setoran Rina 950 pcs jahit tunik katun",
    tone: "warning" as const,
  },
  {
    label: "Uji Anti-Halusinasi · Nama Fiktif",
    prompt: "Catat setoran Fulan Fiktif 50 pcs jahit kemeja linen",
    tone: "danger" as const,
  },
];

function summarizeItems(items?: ProposalItem[]): string {
  if (!items || items.length === 0) return "—";
  return items
    .map((i) => `${i.worker_name}: ${formatNumber(i.qty)} ${i.unit}`)
    .join("; ");
}

function formatTimeWib(iso: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

/**
 * Halaman Pusat AI Human-in-the-Loop (HITL) — dirancang agar juri & owner
 * langsung memahami alur Staging → Tinjauan Manusia → Payroll & Audit Trail.
 */
export default function HitlPage() {
  const [proposals, setProposals] = useState<ProposalData[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [prompt, setPrompt] = useState("");
  const [staging, setStaging] = useState(false);
  const [stageFeedback, setStageFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [propRes, auditRes] = await Promise.all([
        apiFetch<ProposalsResponse>("/api/ai/proposals?limit=50"),
        apiFetch<AuditLogsResponse>("/api/ai/audit-logs?limit=30"),
      ]);
      setProposals(propRes.data ?? []);
      setAuditLogs(auditRes.data ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat data HITL.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
    const handler = () => void loadAll();
    window.addEventListener("gajiin:hitl-updated", handler);
    return () => window.removeEventListener("gajiin:hitl-updated", handler);
  }, [loadAll]);

  const runStage = async (textToRun: string) => {
    const text = textToRun.trim();
    if (!text || staging) return;
    setStaging(true);
    setStageFeedback(null);
    try {
      await apiFetch("/api/ai/agent/stage", {
        method: "POST",
        body: JSON.stringify({ prompt: text }),
      });
      setPrompt("");
      setStageFeedback({
        kind: "success",
        text: "Proposal AI berhasil dibuat dan masuk antrean Tinjauan Manusia (belum masuk payroll).",
      });
      window.dispatchEvent(new Event("gajiin:hitl-updated"));
      await loadAll();
    } catch (err) {
      setStageFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Gagal memproses prompt AI.",
      });
    } finally {
      setStaging(false);
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void runStage(prompt);
  };

  const handleDecided = (result: DecideResult) => {
    setStageFeedback({ kind: "success", text: result.message });
    void loadAll();
  };

  const pending = proposals.filter((p) => p.status === "PENDING_APPROVAL");
  const approvedCount = proposals.filter(
    (p) => p.status === "APPROVED" || p.status === "EDITED_AND_APPROVED",
  ).length;
  const rejectedCount = proposals.filter((p) => p.status === "REJECTED").length;

  return (
    <main className="flex flex-col gap-gutter-lg pt-gutter-sm pb-gutter-lg">
      {/* Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <div className="inline-flex items-center gap-gutter-xs self-start px-gutter-sm py-0.5 rounded-full bg-navy/10 text-navy font-label text-label-sm">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Zero-Trust AI Gate</span>
          </div>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-text">
            AI Human-in-the-Loop (HITL)
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant max-w-2xl">
            AI <strong>tidak pernah</strong> menulis langsung ke payroll. Semua perintah masuk ke tabel staging
            untuk diperiksa manusia, lengkap dengan deteksi anomali dan jejak audit sebelum/sesudah.
          </p>
        </div>

        <Link
          href="/job"
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-surface text-navy shadow-[0_4px_20px_rgba(15,23,42,0.05)] font-label text-label-sm hover:bg-track shrink-0"
        >
          <span>Lihat Job Hasil HITL</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </section>

      {/* Alur 3 Langkah */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md">
        <Card className="flex items-start gap-gutter-sm">
          <span className="w-9 h-9 rounded-full bg-track text-navy inline-flex items-center justify-center font-label text-label-lg shrink-0">
            1
          </span>
          <div>
            <h2 className="font-title text-title-lg text-text">Prompt AI (Staging)</h2>
            <p className="font-label text-label-sm text-light-on-surface-variant mt-0.5">
              Gemini mengekstrak pekerja, job &amp; qty lalu cek tarif aktif tanpa menyentuh tabel payroll.
            </p>
          </div>
        </Card>
        <Card className="flex items-start gap-gutter-sm ring-1 ring-warning-text/30">
          <span className="w-9 h-9 rounded-full bg-warning-bg text-warning-text inline-flex items-center justify-center shrink-0">
            <ShieldAlert className="w-4 h-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-title text-title-lg text-text">Tinjauan Manusia</h2>
            <p className="font-label text-label-sm text-light-on-surface-variant mt-0.5">
              Lonjakan qty (&gt;2,5× rata-rata) diberi peringatan. Pilih Setujui, Ubah, atau Tolak.
            </p>
          </div>
        </Card>
        <Card className="flex items-start gap-gutter-sm">
          <span className="w-9 h-9 rounded-full bg-mint-bg text-mint-text inline-flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-title text-title-lg text-text">Payroll &amp; Audit Log</h2>
            <p className="font-label text-label-sm text-light-on-surface-variant mt-0.5">
              Eksekusi atomik ke <code className="font-mono text-[11px]">job_submissions</code> (sumber <code className="font-mono text-[11px]">AI_HITL</code>) + riwayat audit permanen.
            </p>
          </div>
        </Card>
      </section>

      {/* KPI Ringkas */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        <Card variant={pending.length > 0 ? "navy" : "elevated"} className="flex flex-col gap-1">
          <span
            className={`font-label text-label-sm ${
              pending.length > 0 ? "text-light-on-primary/80" : "text-light-on-surface-variant"
            }`}
          >
            Menunggu Persetujuan
          </span>
          <span
            className={`font-display text-display-md tabular-nums ${
              pending.length > 0 ? "text-light-on-primary" : "text-text"
            }`}
          >
            {pending.length}
          </span>
        </Card>
        <Card className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant">Disetujui / Diedit</span>
          <span className="font-display text-display-md text-mint-text tabular-nums">{approvedCount}</span>
        </Card>
        <Card className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant">Ditolak</span>
          <span className="font-display text-display-md text-red-text tabular-nums">{rejectedCount}</span>
        </Card>
        <Card className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant">Total Audit Log</span>
          <span className="font-display text-display-md text-navy tabular-nums">{auditLogs.length}</span>
        </Card>
      </section>

      {/* Sandbox Input Prompt AI Langsung di Halaman */}
      <Card className="flex flex-col gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-title text-title-lg text-text">Uji Input AI Langsung</h2>
          <p className="font-label text-label-sm text-light-on-surface-variant">
            Ketik perintah setoran atau klik skenario demo di bawah untuk melihat mekanisme staging &amp; deteksi anomali.
          </p>
        </div>

        <div className="flex flex-wrap gap-gutter-xs">
          {DEMO_PROMPTS.map((demo) => (
            <button
              key={demo.label}
              type="button"
              disabled={staging}
              onClick={() => {
                setPrompt(demo.prompt);
                void runStage(demo.prompt);
              }}
              className="px-gutter-md py-1.5 rounded-full bg-bg text-navy font-label text-label-sm hover:bg-track transition-colors cursor-pointer disabled:opacity-60"
            >
              {demo.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-gutter-sm">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Contoh: Masukin setoran Ani 120 pcs jahit kemeja linen"
            disabled={staging}
            className="flex-1 rounded-full border border-track bg-bg/60 px-gutter-lg py-2.5 text-body-md text-text focus:border-navy focus:ring-navy disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={staging || prompt.trim() === ""}
            className="px-gutter-xl py-2.5 rounded-full bg-navy text-light-on-primary font-label text-label-lg hover:bg-navy-light cursor-pointer disabled:opacity-60 shrink-0"
          >
            {staging ? "Memproses AI..." : "Buat Proposal (Staging)"}
          </button>
        </form>

        {stageFeedback ? (
          <div
            className={`rounded-md px-gutter-md py-gutter-sm font-label text-label-sm ${
              stageFeedback.kind === "success"
                ? "bg-mint-bg text-mint-text"
                : "bg-red-bg text-red-text"
            }`}
          >
            {stageFeedback.text}
          </div>
        ) : null}
      </Card>

      {error ? (
        <div className="rounded-md bg-red-bg text-red-text px-gutter-md py-gutter-sm font-label text-label-sm flex justify-between items-center gap-gutter-sm">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadAll()}
            className="px-gutter-md py-1 rounded-full bg-navy text-light-on-primary font-label text-label-sm cursor-pointer"
          >
            Coba Lagi
          </button>
        </div>
      ) : null}

      {/* Antrean Proposal Menunggu Persetujuan */}
      <section className="flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-gutter-sm">
          <h2 className="font-title text-title-lg text-text">Antrean Persetujuan Manusia</h2>
          <Badge tone={pending.length > 0 ? "warning" : "success"}>
            {pending.length} menunggu
          </Badge>
        </div>

        {loading && proposals.length === 0 ? (
          <div className="h-36 rounded-card bg-track animate-pulse" />
        ) : pending.length === 0 ? (
          <Card>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Tidak ada proposal menunggu saat ini. Coba klik salah satu tombol skenario demo di atas.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-gutter-lg items-start">
            {pending.map((proposal) => (
              <AiProposalCard
                key={proposal.id}
                proposal={proposal}
                onDecided={handleDecided}
              />
            ))}
          </div>
        )}
      </section>

      {/* Jejak Audit Otorisasi Manusia */}
      <Card className="flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-gutter-sm">
          <div>
            <h2 className="font-title text-title-lg text-text">Jejak Audit Otorisasi Manusia</h2>
            <p className="font-label text-label-sm text-light-on-surface-variant">
              Setiap keputusan Setujui / Ubah / Tolak dicatat permanen di tabel <code className="font-mono text-[11px]">ai_audit_logs</code>
            </p>
          </div>
          <Badge tone="info">{auditLogs.length} catatan</Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-track text-light-on-surface-variant">
                <th scope="col" className="py-gutter-sm pr-gutter-md font-label text-label-sm">Waktu</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Aksi</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Reviewer</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Sebelum (AI)</th>
                <th scope="col" className="py-gutter-sm px-gutter-md font-label text-label-sm">Sesudah (Final)</th>
                <th scope="col" className="py-gutter-sm pl-gutter-md font-label text-label-sm">Catatan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-track">
              {auditLogs.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-gutter-xl text-center font-body text-body-md text-light-on-surface-variant"
                  >
                    Belum ada keputusan HITL tercatat. Setujui, ubah, atau tolak proposal di atas untuk melihat jejak audit live.
                  </td>
                </tr>
              ) : (
                auditLogs.map((log) => {
                  const tone =
                    log.action === "REJECT"
                      ? "danger"
                      : log.action === "EDIT_APPROVE"
                        ? "warning"
                        : "success";
                  const label =
                    log.action === "REJECT"
                      ? "Ditolak"
                      : log.action === "EDIT_APPROVE"
                        ? "Diubah & Disetujui"
                        : "Disetujui";
                  return (
                    <tr key={log.id} className="align-top">
                      <td className="py-gutter-sm pr-gutter-md font-label text-label-sm text-light-on-surface-variant whitespace-nowrap">
                        {formatTimeWib(log.created_at)}
                      </td>
                      <td className="py-gutter-sm px-gutter-md">
                        <Badge tone={tone}>{label}</Badge>
                      </td>
                      <td className="py-gutter-sm px-gutter-md font-label text-label-sm text-text whitespace-nowrap">
                        {log.actor_name}
                      </td>
                      <td className="py-gutter-sm px-gutter-md font-label text-label-sm text-light-on-surface-variant">
                        {summarizeItems(log.before_payload?.proposed_items)}
                      </td>
                      <td className="py-gutter-sm px-gutter-md font-label text-label-sm text-text">
                        {log.action === "REJECT"
                          ? "Tidak dibuat setoran"
                          : summarizeItems(log.after_payload?.approved_items)}
                      </td>
                      <td className="py-gutter-sm pl-gutter-md font-label text-label-sm text-light-on-surface-variant">
                        {log.notes || "—"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </main>
  );
}
