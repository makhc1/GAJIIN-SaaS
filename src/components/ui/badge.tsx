import type { BadgeTone } from "@/lib/data";

const TONE_CLASS: Record<BadgeTone, string> = {
  success: "bg-mint-bg text-mint-text",
  warning: "bg-warning-bg text-warning-text",
  danger: "bg-red-bg text-red-text",
  info: "bg-track text-navy",
  neutral: "bg-track text-light-on-surface-variant",
  navy: "bg-navy text-light-on-primary",
};

/** Pill badge kecil (status, tag, dsb) sesuai design system gajiin. */
export function Badge({
  tone = "neutral",
  className = "",
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm tabular-nums ${TONE_CLASS[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/** Pemetaan status → tone badge, konsisten di seluruh halaman. */
const STATUS_TONES: Record<string, BadgeTone> = {
  Diverifikasi: "success",
  "Diverifikasi HITL": "success",
  Dibayar: "success",
  "Dibayar & Terkunci": "success",
  "Siap Bayar": "success",
  "Link Siap": "success",
  Dipilih: "success",
  Aktif: "success",
  Gajian: "success",
  "Diverifikasi QC": "success",
  "Masuk payroll": "warning",
  Menunggu: "warning",
  Ditugaskan: "warning",
  Terjadwal: "warning",
  Deadline: "warning",
  Ditolak: "danger",
  "Ditolak QC": "danger",
  Cuti: "neutral",
  Draft: "neutral",
  Dikirim: "info",
  Job: "info",
  Tarif: "success",
};

export function statusTone(status: string): BadgeTone {
  return STATUS_TONES[status] ?? "neutral";
}
