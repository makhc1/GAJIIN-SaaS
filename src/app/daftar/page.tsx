"use client";

import Image from "next/image";
import Link from "next/link";
import { Lock, Mail, User } from "lucide-react";

/**
 * Halaman Daftar Akun GAJIIN (frame Figma /#akun daftar login) — ONE SCREEN.
 * Seluruh konten pas dalam satu viewport (tanpa scroll) di desktop:
 * - Ilustrasi memakai fill + object-contain sehingga menyusut mengikuti
 *   tinggi viewport; headline & paragraf di-overlay di area transparan bawah.
 * - Kartu form memakai ukuran asli Figma (input 569x86, tombol 545x86) dan
 *   otomatis kompak (input 64px, gap rapat) saat viewport pendek
 *   (max-height 860px) agar tetap muat tanpa scroll.
 * - Mobile/tablet (di bawah lg) tetap stacked dan boleh scroll.
 */

/** Input pill Figma: 569x86 radius 25, border #6b7280, icon 41px + placeholder. */
const pillInputClass =
  "w-full h-[86px] [@media(max-height:860px)]:h-[64px] " +
  "rounded-[25px] border border-[#6b7280] bg-surface pl-[100px] pr-gutter-lg " +
  "font-body text-body-md text-text placeholder:text-light-on-surface-variant " +
  "focus:border-navy focus:ring-navy " +
  "[@media(max-height:860px)]:pl-[76px]";

/** Tombol besar Figma: 545x86. */
const bigBtnClass =
  "h-[86px] [@media(max-height:860px)]:h-[64px]";

function IconInput({
  icon: Icon,
  placeholder,
  type = "text",
  autoComplete,
}: {
  icon: typeof User;
  placeholder: string;
  type?: string;
  autoComplete?: string;
}) {
  return (
    <div className="relative">
      <span className="absolute left-[35px] [@media(max-height:860px)]:left-[22px] top-1/2 -translate-y-1/2 inline-flex items-center justify-center">
        <Icon
          className="w-[41px] h-[41px] [@media(max-height:860px)]:w-[30px] [@media(max-height:860px)]:h-[30px] text-light-on-surface-variant"
          strokeWidth={2.5}
          aria-hidden="true"
        />
      </span>
      <input type={type} placeholder={placeholder} autoComplete={autoComplete} className={pillInputClass} />
    </div>
  );
}

export default function DaftarPage() {
  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden max-w-[1440px] mx-auto px-gutter-md md:px-gutter-xl flex flex-col">
      {/* Header 76px: hanya logo */}
      <header className="min-h-[76px] lg:min-h-0 lg:h-[76px] shrink-0 flex items-center">
        <Link href="/dashboard" aria-label="gajiin" className="inline-flex items-center">
          <Image
            src="/images/logo-gajiin.png"
            alt="Logo gajiin"
            width={196}
            height={78}
            priority
            className="h-[48px] [@media(max-height:860px)]:h-[42px] md:h-[58px] w-auto"
          />
        </Link>
      </header>

      <main className="flex-1 lg:min-h-0 flex flex-col lg:flex-row items-center lg:items-stretch gap-gutter-lg lg:gap-[48px] pt-gutter-sm lg:pt-0 pb-gutter-md lg:pb-[40px]">
        {/* ===== KIRI (desktop): ilustrasi fill-height + teks overlay ===== */}
        <section className="hidden lg:flex flex-1 min-w-0 min-h-0 relative items-stretch justify-center">
          <div className="relative h-full w-full max-w-[600px]">
            <Image
              src="/images/ilustrasi-daftar.png"
              alt="Ilustrasi pengelolaan tim gajiin"
              fill
              priority
              sizes="(max-width: 1024px) 0px, 50vw"
              className="object-contain object-top"
            />
            {/* Headline & paragraf di area transparan bawah ilustrasi (sesuai Figma) */}
            <div className="absolute bottom-0 left-0 right-0 max-w-[500px] mx-auto text-center">
              <h1 className="font-headline font-bold text-black text-[26px] xl:text-[30px] leading-[1.3]">
                Satu Langkah Menuju Pengelolaan yang Lebih Mudah!
              </h1>
              <p className="mt-gutter-sm font-body text-[15px] xl:text-[16px] leading-[1.55] text-light-on-surface-variant">
                Bergabung bersama GAJIIN dan nikmati kemudahan mengelola data,
                produktivitas, serta administrasi tim.
              </p>
            </div>
          </div>
        </section>

        {/* ===== KIRI (mobile/tablet): stacked, boleh scroll ===== */}
        <section className="lg:hidden flex flex-col items-center text-center">
          <Image
            src="/images/ilustrasi-daftar.png"
            alt="Ilustrasi pengelolaan tim gajiin"
            width={420}
            height={420}
            priority
            className="w-full max-w-[340px] sm:max-w-[420px] h-auto"
          />
          <h1 className="mt-gutter-md font-headline font-bold text-black text-[24px] sm:text-[28px] leading-[1.3]">
            Satu Langkah Menuju Pengelolaan yang Lebih Mudah!
          </h1>
          <p className="mt-gutter-sm font-body text-[15px] leading-[1.55] text-light-on-surface-variant">
            Bergabung bersama GAJIIN dan nikmati kemudahan mengelola data,
            produktivitas, serta administrasi tim.
          </p>
        </section>

        {/* ===== KANAN: kartu form 676px, dipusatkan vertikal ===== */}
        <section className="w-full max-w-[676px] shrink-0 self-center bg-surface rounded-card shadow-[0_4px_20px_rgba(15,23,42,0.05)] px-gutter-lg md:px-[53px] py-6 md:py-[32px] [@media(max-height:860px)]:py-6">
          {/* Judul kartu */}
          <div className="flex flex-col gap-gutter-xs mb-[24px] [@media(max-height:860px)]:mb-[16px]">
            <h2 className="font-title text-[22px] md:text-[26px] font-semibold text-black">
              Daftar Akun GAJIIN
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Isi data di bawah untuk membuat akun.
            </p>
          </div>

          <form
            className="w-full max-w-[569px] mx-auto flex flex-col gap-[24px] md:gap-[28px] [@media(max-height:860px)]:gap-[14px]"
            onSubmit={(e) => e.preventDefault()}
          >
            {/* 4 input pill dengan placeholder (teks di dalam, sesuai Figma) */}
            <IconInput icon={User} placeholder="Nama Lengkap" autoComplete="name" />
            <IconInput icon={Mail} placeholder="Email Aktif" type="email" autoComplete="email" />
            <IconInput icon={Lock} placeholder="Kata Sandi" type="password" autoComplete="new-password" />
            <IconInput
              icon={Lock}
              placeholder="Konfirmasi Kata Sandi"
              type="password"
              autoComplete="new-password"
            />

            {/* Tombol Daftar: pill navy */}
            <button
              type="submit"
              className={`w-full max-w-[545px] mx-auto ${bigBtnClass} rounded-full bg-navy text-light-on-primary font-label text-[18px] md:text-[20px] cursor-pointer hover:bg-navy-light transition-colors duration-state-change`}
            >
              Daftar
            </button>

            {/* Divider "atau" */}
            <div className="flex items-center gap-gutter-md">
              <span className="flex-1 max-w-[215px] h-px bg-black" />
              <span className="font-body text-body-md text-light-on-surface-variant">atau</span>
              <span className="flex-1 max-w-[215px] h-px bg-black" />
            </div>

            {/* Tombol Google: radius 25 + border, icon Google */}
            <button
              type="button"
              className={`w-full max-w-[545px] mx-auto ${bigBtnClass} rounded-[25px] border border-[#6b7280] bg-surface inline-flex items-center justify-center gap-gutter-md cursor-pointer hover:bg-bg transition-colors duration-state-change`}
            >
              <Image
                src="/images/icon-google.png"
                alt="Logo Google"
                width={56}
                height={56}
                className="w-[36px] h-[36px] md:w-[46px] md:h-[46px]"
              />
              <span className="font-label text-[16px] md:text-[18px] text-light-on-surface-variant">
                Daftar dengan akun Google
              </span>
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
