# gajiin — Front End (Next.js + React + TypeScript)

Front end aplikasi **gajiin** — catat hasil kerja per pcs, verifikasi QC, dan bayar
payroll tepat waktu. Dibangun dari draft Figma "gajiin (Copy)" dengan HTML referensi
sebagai acuan styling 1:1.

## Menjalankan

```bash
npm install
npm run dev      # buka http://localhost:3000
npm run build    # build produksi
npm start        # jalankan hasil build
```

## Stack

- **Next.js 16** (App Router) + **React 19**
- **TypeScript** strict
- **Tailwind CSS 3** dengan design tokens asli gajiin (`navy #2563EB`, `mint-bg`,
  gutter spacing, radius card 20px, tipografi Inter — semuanya di `tailwind.config.ts`)
- **lucide-react** untuk ikon

## Route

| Route             | Halaman                                                        |
| ----------------- | -------------------------------------------------------------- |
| `/`               | Redirect ke `/dashboard`                                        |
| `/onboarding`     | Wizard 3 langkah (template usaha → job & tarif → undang pekerja) |
| `/dashboard`      | Payroll overview: kartu metrik, gauge pekerja aktif, statistik, peta wilayah, job terbaru |
| `/job`            | Daftar job + filter status + state (loading/kosong/error) + drawer detail/buat job |
| `/pekerja`        | Daftar pekerja + detail profil + drawer undang pekerja          |
| `/verifikasi`     | Antrean QC setoran + pratinjau bukti + aksi terima/tolak        |
| `/laporan`        | Tren upah bulanan + peringkat pekerja                           |
| `/payroll`        | Kartu periode + rincian per pekerja                             |
| `/tarif`          | Master job & tarif + drawer tambah tarif                        |
| `/kalender`       | Kalender operasional + jadwal terdekat                          |
| `/pengaturan`     | Profil usaha, peran & hak akses, notifikasi AI                  |
| `/akun`           | Akun pengguna: profil, ubah kata sandi, notifikasi, keluar (frame `/#akun` Figma) |
| `/daftar`         | Daftar Akun GAJIIN — form register + ilustrasi + Google sign-in (frame `/#akun daftar login` Figma) |
| `/slip-gaji`      | Slip gaji pekerja + aksi PDF/WhatsApp                           |
| `/pekerja-mobile` | Tampilan HP pekerja (beranda, lapor, slip, profil) + bottom nav |

Global di semua halaman dalam app: navbar + drawer navigasi mobile +
**gajiin AI Agent** (tombol floating kanan bawah, bisa dibuka/diminimize).

## Struktur

```
src/
├── app/
│   ├── layout.tsx            # root layout + font Inter
│   ├── onboarding/           # wizard (di luar shell)
│   ├── pekerja-mobile/       # tampilan mobile pekerja (di luar shell)
│   └── (app)/                # route group dengan shell aplikasi
│       ├── layout.tsx        # navbar + AI agent
│       ├── dashboard/ … slip-gaji/
├── components/
│   ├── app-shell.tsx         # navbar, badge "sistem aktif", drawer mobile
│   ├── ai-agent.tsx          # floating trigger + panel samping AI
│   ├── dashboard/            # gauge, chart statistik, peta wilayah, kartu job selesai
│   └── ui/                   # Card, Badge, Drawer, Field (design system)
└── lib/
    └── data.ts               # seluruh mock data ter-typed
```

Catatan: seluruh data masih mock (statis) sesuai draft — belum ada backend/API.
Foto bukti kerja di `public/images/` adalah placeholder hasil generate.
