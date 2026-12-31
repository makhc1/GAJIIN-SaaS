"use client";

import { X } from "lucide-react";

/**
 * Drawer kanan (panel samping) — dipakai untuk detail job, tambah pekerja,
 * tambah tarif. Sesuai HTML referensi: fixed kanan, tanpa backdrop.
 */
export function Drawer({
  open,
  onClose,
  title,
  width = "sm:w-[440px]",
  footer,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  width?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  if (!open) return null;

  return (
    <aside
      aria-label={title}
      className={`fixed top-0 right-0 z-50 min-h-screen w-full ${width} bg-surface shadow-[0_8px_32px_rgba(15,23,42,0.18)] p-card-pad flex flex-col justify-between gap-gutter-lg`}
    >
      <div className="flex flex-col gap-gutter-md">
        <header className="flex items-center justify-between">
          <h2 className="font-title text-title-lg text-text">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup drawer"
            className="w-9 h-9 rounded-full bg-track text-text inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </header>
        {children}
      </div>
      {footer ? <footer className="flex items-center gap-gutter-sm">{footer}</footer> : null}
    </aside>
  );
}
