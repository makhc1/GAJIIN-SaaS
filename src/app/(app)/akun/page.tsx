"use client";

import { useState } from "react";
import { Bell, Lock, LogOut, User } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";

type AkunView = "profil" | "sandi" | "notifikasi";

/** Switch toggle hijau (#34C759) — komponen "Notifikasi" di frame /#akun Figma. */
function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={`relative w-16 h-7 rounded-full transition-colors duration-state-change cursor-pointer ${
        on ? "bg-[#34c759]" : "bg-[rgba(60,60,67,0.30)]"
      }`}
    >
      <span
        className={`absolute top-[2px] w-6 h-6 rounded-full bg-white shadow transition-all duration-state-change ${
          on ? "left-[36px]" : "left-[2px]"
        }`}
      />
    </button>
  );
}

/** Input pill besar (radius 25, tinggi 86px) sesuai frame /#akun. */
const pillInputClass =
  "w-full h-[72px] rounded-[25px] border border-[#6b7280] bg-surface px-gutter-lg text-body-md text-text focus:border-navy focus:ring-navy";

/**
 * Halaman Akun (/#akun) — kartu menu kiri (track) + kartu konten kanan.
 * View: Profil akun, Ubah kata sandi, Notifikasi; plus modal konfirmasi Keluar.
 */
export default function AkunPage() {
  const [view, setView] = useState<AkunView>("profil");
  const [notifOn, setNotifOn] = useState(true);
  const [logoutOpen, setLogoutOpen] = useState(false);

  const menu: { id: AkunView | "keluar"; label: string; icon: typeof User }[] = [
    { id: "profil", label: "Profil akun", icon: User },
    { id: "sandi", label: "Ubah kata sandi", icon: Lock },
    { id: "notifikasi", label: "Notifikasi", icon: Bell },
    { id: "keluar", label: "Keluar", icon: LogOut },
  ];

  return (
    <>
      <main className="flex flex-col gap-gutter-lg pt-gutter-sm pb-gutter-lg">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* Kartu menu kiri (track) */}
          <article className="lg:col-span-5 xl:col-span-4 bg-track rounded-card p-card-pad shadow-[0_4px_20px_rgba(15,23,42,0.05)] flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs pb-gutter-sm">
              <h1 className="font-title text-title-lg text-text">Admin Owner</h1>
              <p className="font-label text-label-sm text-light-on-surface-variant">Owner - Gajiin</p>
              <div className="h-px w-full bg-black/40" />
            </div>

            <div className="flex flex-col gap-gutter-sm">
              {menu.map((item) => {
                const isKeluar = item.id === "keluar";
                const active = view === item.id;
                const Icon = item.icon;
                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => (isKeluar ? setLogoutOpen(true) : setView(item.id as AkunView))}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        isKeluar ? setLogoutOpen(true) : setView(item.id as AkunView);
                      }
                    }}
                    className={`flex items-center gap-gutter-md h-[72px] px-gutter-md rounded-[25px] bg-surface text-left transition-shadow duration-state-change cursor-pointer ${
                      active ? "ring-2 ring-navy" : ""
                    }`}
                  >
                    <span
                      className={`w-12 h-12 rounded-full inline-flex items-center justify-center shrink-0 ${
                        active ? "bg-[#cdd3e0]" : "bg-[#cdd4e1]"
                      }`}
                    >
                      <Icon className="w-5 h-5 text-white" strokeWidth={active ? 4 : 2.5} aria-hidden="true" />
                    </span>
                    <span className="flex-1 font-label text-label-lg text-light-on-surface-variant">
                      {item.label}
                    </span>
                    {item.id === "notifikasi" ? <Toggle on={notifOn} onChange={setNotifOn} /> : null}
                  </div>
                );
              })}
            </div>
          </article>

          {/* Kartu konten kanan */}
          <Card className="lg:col-span-7 xl:col-span-8">
            {/* View: Profil akun */}
            {view === "profil" ? (
              <div className="flex flex-col items-center gap-gutter-lg">
                <span className="w-[158px] h-[158px] rounded-full bg-navy text-light-on-primary inline-flex items-center justify-center font-display text-[64px] leading-none">
                  A
                </span>

                <div className="w-full max-w-[569px] flex flex-col gap-gutter-md">
                  <Field label="Nama Lengkap">
                    <input type="text" defaultValue="Admin Owner" className={pillInputClass} />
                  </Field>
                  <Field label="Email">
                    <input type="email" defaultValue="Gajiin@gmail.id" className={pillInputClass} />
                  </Field>
                  <Field label="Nomor Telepon">
                    <input type="tel" defaultValue="0812-0000-0000" className={pillInputClass} />
                  </Field>
                  <Field label="Peran">
                    <input
                      type="text"
                      defaultValue="Owner"
                      disabled
                      className={`${pillInputClass} opacity-40 text-[rgba(71,85,105,0.54)]`}
                    />
                  </Field>

                  <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm">
                    <button
                      type="button"
                      className="h-[55px] px-gutter-xl rounded-full bg-surface border border-[#6b7280] font-label text-label-lg text-light-on-surface-variant cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      className="h-[55px] px-gutter-xl rounded-full bg-navy text-light-on-primary font-label text-label-lg cursor-pointer"
                    >
                      Simpan Profil
                    </button>
                  </div>
                </div>
              </div>
            ) : null}

            {/* View: Ubah kata sandi */}
            {view === "sandi" ? (
              <div className="w-full max-w-[569px] mx-auto flex flex-col gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <h2 className="font-title text-title-lg text-text">Ubah kata sandi</h2>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Anda akan menggunakan kata sandi ini untuk login ke akun anda. Gunakan minimal
                    8 huruf dan angka.
                  </p>
                </div>

                <Field label="Kata sandi saat ini">
                  <input type="password" defaultValue="********" className={pillInputClass} />
                </Field>
                <Field label="Kata sandi baru">
                  <input type="password" defaultValue="********" className={pillInputClass} />
                </Field>
                <Field label="Tulis ulang kata sandi baru">
                  <input type="password" defaultValue="********" className={pillInputClass} />
                </Field>

                <button
                  type="button"
                  className="self-start font-body text-body-md text-light-on-surface-variant hover:text-text cursor-pointer"
                >
                  Lupa kata sandi anda?
                </button>

                <button
                  type="button"
                  className="w-full max-w-[523px] h-[70px] rounded-full bg-navy text-light-on-primary font-label text-label-lg cursor-pointer mt-gutter-sm"
                >
                  Ubah kata sandi
                </button>
              </div>
            ) : null}

            {/* View: Notifikasi */}
            {view === "notifikasi" ? (
              <div className="w-full max-w-[569px] mx-auto flex flex-col gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <h2 className="font-title text-title-lg text-text">Notifikasi</h2>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Atur pengingat dan peringatan yang dikirim ke akun Anda.
                  </p>
                </div>

                <div className="rounded-[25px] bg-bg p-gutter-lg flex flex-col gap-gutter-md">
                  <div className="flex items-center justify-between gap-gutter-md">
                    <div>
                      <p className="font-label text-label-lg text-text">Peringatan setoran</p>
                      <p className="font-body text-body-md text-light-on-surface-variant">
                        Peringatkan jika ada setoran dobel atau jumlah tidak wajar
                      </p>
                    </div>
                    <Toggle on={notifOn} onChange={setNotifOn} />
                  </div>
                  <div className="h-px bg-track" />
                  <div className="flex items-center justify-between gap-gutter-md">
                    <div>
                      <p className="font-label text-label-lg text-text">Tutup buku payroll</p>
                      <p className="font-body text-body-md text-light-on-surface-variant">
                        Ingatkan jadwal tutup buku payroll 1 hari sebelumnya
                      </p>
                    </div>
                    <Toggle on={notifOn} onChange={setNotifOn} />
                  </div>
                </div>
              </div>
            ) : null}
          </Card>
        </div>
      </main>

      {/* Modal konfirmasi keluar — overlay abu semi-transparan sesuai frame /#akun */}
      {logoutOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md">
          <div className="absolute inset-0 bg-[rgba(107,114,128,0.59)]" onClick={() => setLogoutOpen(false)} />
          <div className="relative w-full max-w-[552px] rounded-card bg-[rgba(107,114,128,0.59)] shadow-[0_8px_32px_rgba(15,23,42,0.18)] px-gutter-xl py-gutter-xl flex flex-col items-center gap-gutter-lg">
            <p className="font-label text-label-lg text-white text-center">
              Apakah Anda yakin ingin keluar dari akun ini?
            </p>
            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => setLogoutOpen(false)}
                className="h-16 px-gutter-xl rounded-[25px] bg-navy text-light-on-primary font-label text-label-lg cursor-pointer"
              >
                Ya, keluar
              </button>
              <button
                type="button"
                onClick={() => setLogoutOpen(false)}
                className="h-16 px-gutter-xl rounded-[25px] bg-surface text-light-on-surface-variant font-label text-label-lg cursor-pointer"
              >
                Batalkan
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
