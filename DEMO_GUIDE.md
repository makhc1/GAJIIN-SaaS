# Panduan Demo Website **Gajiin** (untuk Juri / Presentasi)

Panduan ini berisi urutan demo **5–7 menit** agar juri langsung memahami nilai utama **Gajiin**—terutama arsitektur **Zero-Trust AI Human-in-the-Loop (HITL)**—beserta skenario klik demi klik yang sudah siap pakai.

---

## 1. Checklist Sebelum Demo

1. Pastikan file `.env.local` sudah terisi (`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`).
2. Pastikan server berjalan:
   ```bash
   npm run dev
   ```
   Akses utama: `http://localhost:3000` (otomatis mengarah ke `/dashboard`).
3. Data demo yang sudah tersedia di database:
   - **8 pekerja aktif** (Konveksi, Agensi konten, Kurir lokal)
   - **5 jenis job & tarif** aktif
   - **1.228 transaksi setoran** (Juli–Desember 2026)
   - **1 proposal AI siap tinjau** (`PENDING_APPROVAL`): **Rina Kusuma · 950 pcs Jahit Tunik Katun** (peringatan anomali +764%)
   - **Data bonus, potongan & kasbon** periode berjalan (`28 Des 2026 – 3 Jan 2027`):
     - Ani Lestari: Bonus `Rp50.000`, Cicilan Kasbon `Rp100.000`, Sisa Kasbon `Rp100.000`
     - Rina Kusuma: Bonus `Rp150.000`
     - Budi Santoso: Potongan `Rp20.000`, Cicilan Kasbon `Rp50.000`, Sisa Kasbon `Rp150.000`
     - Dedi Kurniawan: Sisa Kasbon `Rp100.000`

> **Tips**: Buka 2 tab browser sebelum tampil—Tab 1 di `/dashboard`, Tab 2 di `/pekerja-mobile` (atau mode responsive HP)—supaya alur pekerja ke owner terlihat mulus.

---

## 2. Alur Demo yang Direkomendasikan (5–7 Menit)

### Menit 0–1 — Pembuka di `/dashboard`
- Tunjukkan **Payroll Overview**:
  - Total upah periode ini, sudah dibayar, dan pekerja aktif diambil **langsung dari Supabase** (bukan data statis).
  - Klik toggle periode **Mingguan / Bulanan** dan **Export CSV** untuk menunjukkan data dinamis.
  - Scroll singkat ke **Statistik** (`Output Job` / `Performa Pekerja`) dan **Job per bidang** (klik pill `Konveksi`, `Agensi konten`, `Kurir lokal`).
- **Jembatan ke fitur utama**: tunjuk **banner kuning peringatan HITL** di bagian atas Dashboard (dan badge angka di menu navbar **`AI HITL`** serta tombol floating **`AI HITL`** di kanan bawah).
- **Kalimat kunci**: *"Di Gajiin, AI tidak pernah menulis langsung ke payroll. Semua masukan AI wajib melewati gerbang persetujuan manusia."*

---

### Menit 1–3 — Fitur Inti: **AI Human-in-the-Loop (`/hitl`)**
Klik tombol **`Tinjau Sekarang →`** pada banner (atau menu **`AI HITL`** di navbar).

1. **Jelaskan alur 3 langkah di atas halaman**:
   - `1. Prompt AI (Staging)` → Gemini ekstrak entitas & cek tarif aktif tanpa menyentuh tabel payroll.
   - `2. Tinjauan Manusia` → Anomali otomatis ditandai; wajib **Setujui**, **Ubah**, atau **Batal**.
   - `3. Payroll & Audit Log` → Eksekusi atomik ke `job_submissions` (`AI_HITL`) + jejak audit permanen.
2. **Demo 1 — Proposal Anomali (Bawaan Seed)**:
   - Lihat kartu **Rina Kusuma · 950 pcs Jahit Tunik Katun**.
   - Tunjukkan kotak **peringatan lonjakan** (`950 pcs vs rata-rata 110 pcs`) dan panel **Alasan AI** (`ekstrak_entitas()`, `cek_tarif_pekerja()`, `deteksi_anomali()`) yang langsung terbuka.
   - Klik **Ubah** → koreksi jumlah menjadi `110` → klik **Setujui Perubahan**. *(Alternatif: klik **Batal** untuk menunjukkan tidak ada setoran yang masuk ke payroll saat ditolak.)*
3. **Demo 2 — Uji Input AI Live (1-Klik)**:
   - Di kartu **Uji Input AI Langsung**, klik **`Normal · Ani 120 pcs`**.
   - Tunggu respons Gemini → kartu proposal baru muncul → klik **Setujui**.
   - Klik **`Uji Anti-Halusinasi · Nama Fiktif`** → tunjukkan sistem **menolak** (`HTTP 422`) karena pekerja tidak ada di database; AI tidak mengarang nama pekerja lain.
4. **Demo 3 — Jejak Audit & Bukti Anti-Manipulasi**:
   - Scroll ke tabel **Jejak Audit Otorisasi Manusia** (`ai_audit_logs`): tunjukkan kolom `Aksi`, `Reviewer`, `Sebelum (AI)`, `Sesudah (Final)`, dan `Catatan`.
   - Buka menu **`Job`** (`/job`) → klik tab filter **`HITL AI`** untuk membuktikan setoran yang disetujui tadi benar-benar masuk dengan status `Diverifikasi HITL`.

---

### Menit 3–4 — Alur Pekerja & Verifikasi QC (`/pekerja-mobile` → `/verifikasi`)
1. Buka **`/pekerja-mobile`** (tab kedua):
   - Tunjukkan estimasi upah bulan ini, sisa kasbon, dan riwayat setoran pekerja.
   - Masuk tab **Lapor** → pilih job & isi jumlah (mis. `25`) → klik **Kirim Laporan**.
   - Setoran masuk berstatus **`Dikirim`** (belum dihitung ke upah bersih sebelum lolos QC).
2. Kembali ke tab owner → buka **`/verifikasi`**:
   - Pilih setoran terbaru di antrean sebelah kiri.
   - Isi **Jumlah Diterima** (mis. `22` dari `25` karena 3 reject QC) → klik **Terima Sebagian**.
   - Jelaskan bahwa upah dihitung **otomatis dari jumlah yang diterima QC**, bukan jumlah yang dilaporkan pekerja.

---

### Menit 4–5 — Payroll, Bonus/Potongan/Kasbon & Slip Gaji (`/payroll` → `/slip-gaji` → `/pekerja`)
1. Buka **`/payroll`**:
   - Tunjukkan kartu periode mingguan dan tabel rincian per pekerja (`Upah Job`, `Bonus`, `Potongan`, `Cicilan Kasbon`, `Upah Bersih`).
   - Klik tombol **`+ Atur`** pada salah satu pekerja (mis. **Ani Lestari**):
     - Tunjukkan **Sisa Kasbon Pekerja** dan rincian penyesuaian periode ini.
     - Tambah **Bonus** (atau coba isi **Cicilan Kasbon** melebihi sisa kasbon untuk menunjukkan sistem otomatis menolak).
     - Hapus penyesuaian jika ingin menunjukkan saldo kasbon otomatis kembali (cascade).
   - Klik **`Ekspor Daftar Transfer`** untuk mengunduh CSV payroll.
   - *(Opsional)* Klik **Bayar** pada satu pekerja — jelaskan proteksi pembayaran ganda (tidak bisa dibayar dua kali).
2. Klik **`Lihat Slip Gaji`** (langsung membuka **`/slip-gaji`** sesuai pekerja & periode terpilih):
   - Tunjukkan rincian job, **Bonus** (hijau), **Potongan** / **Cicilan Kasbon** (merah), dan **Sisa saldo kasbon**.
   - Tunjukkan tombol **Unduh PDF** (print dialog) dan **Bagikan ke WhatsApp** (menyiapkan pesan otomatis ke nomor WA pekerja).
3. Singgah sebentar ke **`/pekerja`**:
   - Tunjukkan kolom **Sisa Kasbon** dan drawer **Kelola Kasbon** (tambah pinjaman / bayar cicilan manual + riwayat).

---

### Menit 5–6 — Laporan, Kalender & Master Tarif (`/laporan`, `/kalender`, `/tarif`)
- **`/laporan`**: ganti filter bidang (`Konveksi`, `Agensi konten`, `Kurir lokal`), urutan (`Total Output`, `Total Upah`, `Lolos QC`), dan tren (`3`, `6`, `12` bulan).
- **`/kalender`**: tunjukkan navigasi antar bulan, indikator job/QC harian, dan jadwal tutup buku payroll.
- **`/tarif`**: jelaskan bahwa perubahan tarif berlaku ke depan dan **tidak mengubah upah job lama** karena `applied_rate` disalin saat transaksi dibuat.

---

## 3. Poin Penutup & Pertanyaan Juri yang Sering Muncul

- **Kenapa tidak pakai AI langsung menulis ke database?**
  Karena payroll adalah data finansial sensitif. AI selalu masuk ke `ai_proposals` (staging), melewati deteksi anomali, dan hanya bisa ditulis ke `job_submissions` lewat RPC atomik `decide_ai_proposal` setelah otorisasi manusia.
- **Bagaimana mencegah double-approve atau race condition?**
  RPC PostgreSQL mengunci baris proposal dengan `FOR UPDATE` dan menolak keputusan ulang (`HTTP 409`).
- **Bagaimana mencegah halusinasi nama pekerja/tarif?**
  Backend memvalidasi ulang hasil ekstraksi Gemini terhadap daftar pekerja aktif & tarif aktif di database, menolak nama tidak dikenal/ambigu (`HTTP 422`), dan mengambil tarif resmi dari database—bukan dari angka tebakan LLM.
- **Bagaimana agar data payroll tidak terpotong di dataset besar?**
  Seluruh query agregasi memakai helper pagination `fetchAllRows()` sehingga tetap akurat di atas batas default 1.000 baris PostgREST/Supabase.
- **Status fitur lanjutan (roadmap produksi)**:
  Autentikasi multi-tenant (Supabase Auth + tabel `workspaces` / `workspace_members`), upload foto bukti kerja ke Supabase Storage, dan penguncian tombol edit/hapus setelah periode berstatus `Dibayar & Terkunci`.

---

## 4. Reset Data Demo Setelah Latihan

Jika sudah mencoba banyak skenario dan ingin mengembalikan database ke kondisi bersih seperti awal:
- Jalankan ulang `supabase/seed.sql` (mengembalikan pekerja, tarif, 1.228 setoran, dan 1 proposal AI Rina 950 pcs).
- Jalankan ulang `supabase/seed_adjustments.sql` (mengembalikan data bonus, potongan, dan kasbon demo).
