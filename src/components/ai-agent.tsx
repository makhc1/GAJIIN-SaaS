"use client";

import { useState } from "react";
import { ArrowUp, Minus, Sparkles, Square, X } from "lucide-react";

/**
 * gajiin AI Agent — tombol floating kanan bawah + panel samping (~400px)
 * sesuai frame "dashboard yg klw pencet ai" di Figma.
 * Bisa dibuka, ditutup, dan diminimize (hanya header yang tersisa).
 */
export function AiAgent() {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);

  const closePanel = () => {
    setOpen(false);
    setMinimized(false);
  };

  const toggleMinimize = () => setMinimized((v) => !v);

  return (
    <>
      {/* Trigger floating (kanan bawah) */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Tutup panel gajiin AI Agent" : "Buka panel gajiin AI Agent"}
        aria-controls="ai-agent-panel"
        aria-expanded={open}
        className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-navy text-light-on-primary shadow-[0_8px_24px_rgba(37,99,235,0.35)] inline-flex items-center justify-center hover:scale-105 transition-transform duration-state-change cursor-pointer"
      >
        {open ? (
          <X className="w-6 h-6" aria-hidden="true" />
        ) : (
          <Sparkles className="w-6 h-6" aria-hidden="true" />
        )}
      </button>

      {/* Panel samping */}
      {open ? (
        <aside
          id="ai-agent-panel"
          aria-label="Panel gajiin AI Agent"
          className={`fixed top-0 right-0 z-50 min-h-screen w-full sm:w-[400px] bg-bg shadow-[0_8px_32px_rgba(15,23,42,0.18)] p-card-pad flex flex-col justify-between gap-gutter-md ${
            minimized ? "ai-minimized" : ""
          }`}
        >
          <div className="flex flex-col gap-gutter-md">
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

            <div id="ai-agent-body" className="flex flex-col justify-between gap-gutter-md flex-1 min-h-0">
              {/* Bubble perintah pengguna */}
              <div className="self-end max-w-[85%] rounded-card bg-navy text-light-on-primary px-gutter-md py-gutter-sm">
                <p className="font-body text-body-md">Masukin setoran: Ani 120 pcs, Budi 95 pcs</p>
              </div>

              {/* Kartu pratinjau aksi AI */}
              <article className="bg-surface rounded-card p-card-pad shadow-[0_4px_20px_rgba(15,23,42,0.05)] flex flex-col gap-gutter-md">
                <header className="flex items-center justify-between gap-gutter-sm">
                  <h3 className="font-label text-label-lg text-text">Pratinjau Catatan Hasil</h3>
                  <span className="px-gutter-sm py-0.5 rounded-full bg-mint-bg text-mint-text font-label text-label-sm">
                    AI
                  </span>
                </header>
                <div className="flex flex-col gap-gutter-sm text-body-md">
                  <div className="flex items-center justify-between py-gutter-xs border-b border-track">
                    <span className="text-light-on-surface-variant">Ani Lestari (Jahit)</span>
                    <span className="font-label text-label-lg text-text tabular-nums">120 pcs · Rp360.000</span>
                  </div>
                  <div className="flex items-center justify-between py-gutter-xs">
                    <span className="text-light-on-surface-variant">Budi Santoso (Antar)</span>
                    <span className="font-label text-label-lg text-text tabular-nums">95 paket · Rp380.000</span>
                  </div>
                </div>
                <footer className="flex items-center gap-gutter-sm">
                  <button
                    type="button"
                    className="flex-1 py-gutter-sm px-gutter-md rounded-full bg-navy text-light-on-primary font-label text-label-lg hover:bg-navy-light transition-colors duration-state-change cursor-pointer"
                  >
                    Setujui
                  </button>
                  <button
                    type="button"
                    className="py-gutter-sm px-gutter-md rounded-full bg-secondary text-light-on-primary font-label text-label-lg hover:bg-secondary/90 transition-colors duration-state-change cursor-pointer"
                  >
                    Ubah
                  </button>
                  <button
                    type="button"
                    onClick={closePanel}
                    className="py-gutter-sm px-gutter-md rounded-full bg-bg text-light-on-surface-variant font-label text-label-lg hover:text-text transition-colors duration-state-change cursor-pointer"
                  >
                    Batal
                  </button>
                </footer>
              </article>
            </div>
          </div>

          {/* Input perintah */}
          <form
            className="flex items-center gap-gutter-sm bg-surface rounded-full p-1.5 pl-gutter-md shadow-[0_4px_20px_rgba(15,23,42,0.05)]"
            onSubmit={(e) => e.preventDefault()}
          >
            <input
              type="text"
              placeholder="Ketik perintah payroll..."
              className="flex-1 border-0 bg-transparent text-body-md text-text placeholder:text-light-on-surface-variant focus:ring-0 p-0"
            />
            <button
              type="submit"
              aria-label="Kirim perintah"
              className="w-9 h-9 rounded-full bg-navy text-light-on-primary inline-flex items-center justify-center hover:bg-navy-light transition-colors duration-state-change cursor-pointer"
            >
              <ArrowUp className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </aside>
      ) : null}
    </>
  );
}
