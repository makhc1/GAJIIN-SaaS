"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, Settings } from "lucide-react";
import { NAV_ITEMS } from "@/lib/data";

const DESKTOP_ACTIVE =
  "px-gutter-md py-gutter-sm rounded-full bg-navy text-light-on-primary shadow-[0_4px_14px_rgba(37,99,235,0.22)] font-label text-label-lg whitespace-nowrap transition-colors duration-state-change";
const DESKTOP_INACTIVE =
  "px-gutter-md py-gutter-sm rounded-full text-light-on-surface-variant hover:bg-surface/80 hover:text-text font-label text-label-lg whitespace-nowrap transition-colors duration-state-change";
const MOBILE_ACTIVE =
  "px-gutter-md py-gutter-sm rounded-full bg-navy text-light-on-primary text-center font-label text-label-lg";
const MOBILE_INACTIVE =
  "px-gutter-md py-gutter-sm rounded-full bg-surface text-light-on-surface-variant text-center font-label text-label-lg hover:bg-track transition-colors duration-state-change";

/**
 * Shell aplikasi (halaman owner/admin): navbar, badge "Sistem aktif",
 * akses pengaturan, avatar, dan drawer navigasi mobile.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="max-w-[1440px] mx-auto px-gutter-md md:px-gutter-xl">
      {/* Navbar (~76px, menyatu dengan background halaman) */}
      <header className="min-h-[76px] py-gutter-md flex items-center justify-between gap-gutter-md">
        <Link href="/dashboard" aria-label="gajiin" className="inline-flex items-center shrink-0">
          <Image
            src="/images/logo-gajiin.png"
            alt="Logo gajiin"
            width={120}
            height={48}
            priority
            className="h-[42px] w-auto"
          />
        </Link>

        <nav aria-label="Navigasi utama" className="hidden xl:flex items-center gap-gutter-xs">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={isActive(item.href) ? DESKTOP_ACTIVE : DESKTOP_INACTIVE}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-gutter-sm shrink-0">
          <span className="hidden lg:inline-flex items-center gap-gutter-sm bg-mint-bg text-mint-text px-gutter-md py-[6px] rounded-full font-label text-label-sm">
            <span className="w-2 h-2 rounded-full bg-teal" aria-hidden="true"></span>
            Sistem aktif
          </span>
          <Link
            href="/pengaturan"
            aria-label="Pengaturan"
            className="w-10 h-10 rounded-full bg-surface text-text inline-flex items-center justify-center shadow-[0_2px_8px_rgba(15,23,42,0.06)] hover:bg-track transition-colors duration-state-change"
          >
            <Settings className="w-5 h-5" aria-hidden="true" />
          </Link>
          <Link
            href="/akun"
            aria-label="Profil pengguna A"
            className="w-10 h-10 rounded-full bg-navy text-light-on-primary inline-flex items-center justify-center font-label text-label-lg hover:bg-navy-light transition-colors duration-state-change"
          >
            A
          </Link>
          <button
            type="button"
            aria-label="Buka menu navigasi"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className="xl:hidden w-10 h-10 rounded-full bg-surface text-text inline-flex items-center justify-center shadow-[0_2px_8px_rgba(15,23,42,0.06)] hover:bg-track transition-colors duration-state-change"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Drawer navigasi mobile */}
      {mobileOpen ? (
        <div className="xl:hidden bg-surface rounded-card p-gutter-md shadow-[0_4px_16px_rgba(15,23,42,0.08)] -mt-gutter-sm mb-gutter-sm">
          <nav aria-label="Navigasi mobile" className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
                className={isActive(item.href) ? MOBILE_ACTIVE : MOBILE_INACTIVE}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      ) : null}

      {children}
    </div>
  );
}
