/**
 * Semua data mock untuk front end gajiin.
 * Konten disalin dari HTML referensi + Figma draft agar tampilan identik.
 */

export type BadgeTone =
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "neutral"
  | "navy";

export type JobStatus =
  | "Dikirim"
  | "Diverifikasi"
  | "Masuk payroll"
  | "Dibayar"
  | "Ditolak"
  | "Ditolak QC";

export const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/job", label: "Job" },
  { href: "/pekerja", label: "Pekerja" },
  { href: "/verifikasi", label: "Verifikasi" },
  { href: "/laporan", label: "Laporan" },
  { href: "/payroll", label: "Payroll" },
  { href: "/tarif", label: "Tarif" },
  { href: "/kalender", label: "Kalender" },
] as const;

/* ---------------------------------- Dashboard ---------------------------------- */

export const DASHBOARD = {
  totalUpah: "Rp54.237.600",
  totalUpahDelta: "↑ 22%",
  sudahDibayar: "Rp27.591.600",
  sudahDibayarDelta: "↑ 8%",
  pekerjaAktif: 143,
  pekerjaAktifDelta: "+25%",
} as const;

export interface RecentJob {
  job: string;
  business: string;
  worker: string;
  received: string;
  wage: string;
  status: string;
}

export const RECENT_JOBS: RecentJob[] = [
  {
    job: "Jahit Kemeja Linen",
    business: "Konveksi",
    worker: "Ani Lestari",
    received: "115 pcs (5 tolak)",
    wage: "Rp345.000",
    status: "Diverifikasi",
  },
  {
    job: "Edit Video Reels Produk",
    business: "Agensi konten",
    worker: "Rina Kusuma",
    received: "10 konten",
    wage: "Rp1.250.000",
    status: "Masuk payroll",
  },
  {
    job: "Antar Paket Zona Barat",
    business: "Kurir lokal",
    worker: "Budi Santoso",
    received: "64 paket",
    wage: "Rp256.000",
    status: "Dibayar",
  },
  {
    job: "Obras & Pasang Kancing",
    business: "Konveksi",
    worker: "Dedi Kurniawan",
    received: "85 pcs",
    wage: "Rp170.000",
    status: "Ditolak QC",
  },
];

export const JOB_RANGES = {
  "24h": { label: "24 jam", count: "312", badge: "+9%", pct: 42, today: "+312 hari ini" },
  "3d": { label: "3 hari", count: "894", badge: "+14%", pct: 56, today: "+210 hari ini" },
  week: { label: "Seminggu", count: "2.057", badge: "+21%", pct: 69, today: "+210 hari ini" },
  month: { label: "Bulan", count: "8.410", badge: "+18%", pct: 84, today: "+210 hari ini" },
} as const;

export type JobRangeKey = keyof typeof JOB_RANGES;

export interface StatsItem {
  day: string;
  h: number;
  delta: string;
  up: boolean;
  active: boolean;
}

export const STATS_CHART: Record<"output" | "worker", StatsItem[]> = {
  output: [
    { day: "Sen", h: 52, delta: "+12%", up: true, active: false },
    { day: "Sel", h: 68, delta: "+18%", up: true, active: false },
    { day: "Rab", h: 46, delta: "-6%", up: false, active: false },
    { day: "Kam", h: 92, delta: "+24%", up: true, active: true },
    { day: "Jum", h: 74, delta: "+15%", up: true, active: false },
    { day: "Sab", h: 60, delta: "-3%", up: false, active: false },
    { day: "Min", h: 42, delta: "+8%", up: true, active: false },
  ],
  worker: [
    { day: "Ani", h: 88, delta: "+21%", up: true, active: true },
    { day: "Rina", h: 76, delta: "+16%", up: true, active: false },
    { day: "Budi", h: 64, delta: "+9%", up: true, active: false },
    { day: "Sari", h: 58, delta: "+5%", up: true, active: false },
    { day: "Dedi", h: 44, delta: "-4%", up: false, active: false },
    { day: "Tono", h: 52, delta: "+7%", up: true, active: false },
    { day: "Maya", h: 69, delta: "+11%", up: true, active: false },
  ],
};

export interface Region {
  id: string;
  region: string;
  jobs: number;
  sector: string;
  dominant: string;
  cx: number;
  cy: number;
}

export const REGIONS: Region[] = [
  { id: "medan", region: "Medan", jobs: 318, sector: "Kurir lokal", dominant: "Kurir lokal", cx: 56, cy: 58 },
  { id: "jabodetabek", region: "Jabodetabek", jobs: 615, sector: "Agensi konten", dominant: "Agensi konten", cx: 142, cy: 142 },
  { id: "bandung", region: "Bandung", jobs: 842, sector: "Konveksi", dominant: "Konveksi (cut & jahit)", cx: 164, cy: 149 },
  { id: "surabaya", region: "Surabaya", jobs: 214, sector: "Konveksi", dominant: "Konveksi", cx: 216, cy: 147 },
  { id: "makassar", region: "Makassar", jobs: 68, sector: "Kurir lokal", dominant: "Kurir lokal", cx: 308, cy: 105 },
];

/* ------------------------------------- Job ------------------------------------- */

export type JobViewState = "normal" | "loading" | "empty" | "error";

export interface JobRow {
  job: string;
  worker: string;
  qty: string;
  rate: string;
  estimate: string;
  status: JobStatus;
}

export const JOBS: JobRow[] = [
  {
    job: "Jahit Kemeja Linen",
    worker: "Ani Lestari",
    qty: "120 pcs (115 terima)",
    rate: "Rp3.000",
    estimate: "Rp345.000",
    status: "Diverifikasi",
  },
  {
    job: "Edit Video Reels Produk",
    worker: "Rina Kusuma",
    qty: "10 konten",
    rate: "Rp125.000",
    estimate: "Rp1.250.000",
    status: "Masuk payroll",
  },
  {
    job: "Antar Paket Zona Barat",
    worker: "Budi Santoso",
    qty: "64 paket",
    rate: "Rp4.000",
    estimate: "Rp256.000",
    status: "Dibayar",
  },
  {
    job: "Obras & Pasang Kancing",
    worker: "Dedi Kurniawan",
    qty: "85 pcs",
    rate: "Rp2.000",
    estimate: "Rp170.000",
    status: "Ditolak",
  },
];

export const JOB_STATUS_FILTERS: { key: JobStatus | "all"; label: string }[] = [
  { key: "all", label: "Semua (12)" },
  { key: "Dikirim", label: "Dikirim" },
  { key: "Diverifikasi", label: "Diverifikasi" },
  { key: "Masuk payroll", label: "Masuk payroll" },
  { key: "Dibayar", label: "Dibayar" },
  { key: "Ditolak", label: "Ditolak" },
];

export const JOB_DETAIL = {
  worker: "Ani Lestari",
  setoran: "120 / 115 pcs",
  upahBersih: "Rp345.000",
} as const;

/* ----------------------------------- Pekerja ----------------------------------- */

export interface WorkerRow {
  name: string;
  field: string;
  kasbon: string;
  total: string;
  status: "Aktif" | "Cuti";
}

export interface WorkerDetail extends WorkerRow {
  meta: string;
  badge: string;
  history: { job: string; detail: string; amount: string; highlight?: boolean }[];
}

export const WORKERS: WorkerDetail[] = [
  {
    name: "Ani Lestari",
    field: "Konveksi · Jahit",
    kasbon: "Rp200.000",
    total: "Rp1.485.000",
    status: "Aktif",
    meta: "Penjahit Senior · Bandung · 0812-3456-7890",
    badge: "Tarif Khusus",
    history: [
      { job: "Jahit Kemeja Linen", detail: "115 pcs × Rp3.000", amount: "Rp345.000", highlight: true },
      { job: "Jahit Tunik Katun", detail: "285 pcs × Rp4.000", amount: "Rp1.140.000" },
    ],
  },
  {
    name: "Rina Kusuma",
    field: "Agensi Konten",
    kasbon: "Rp0",
    total: "Rp2.750.000",
    status: "Aktif",
    meta: "Konten Kreator · Jakarta · 0813-1111-2222",
    badge: "Tarif Khusus",
    history: [
      { job: "Edit Video Reels Produk", detail: "22 konten × Rp125.000", amount: "Rp2.750.000", highlight: true },
    ],
  },
  {
    name: "Budi Santoso",
    field: "Kurir Lokal",
    kasbon: "Rp150.000",
    total: "Rp1.120.000",
    status: "Aktif",
    meta: "Kurir Zona Barat · Bandung · 0813-3333-4444",
    badge: "Tarif Standar",
    history: [
      { job: "Antar Paket Zona Barat", detail: "280 paket × Rp4.000", amount: "Rp1.120.000", highlight: true },
    ],
  },
  {
    name: "Dedi Kurniawan",
    field: "Konveksi · Obras",
    kasbon: "Rp0",
    total: "Rp890.000",
    status: "Cuti",
    meta: "Obras & Kancing · Cimahi · 0813-5555-6666",
    badge: "Tarif Standar",
    history: [
      { job: "Obras & Pasang Kancing", detail: "445 pcs × Rp2.000", amount: "Rp890.000", highlight: true },
    ],
  },
];

/* ---------------------------------- Verifikasi ---------------------------------- */

export interface VerifItem {
  id: string;
  name: string;
  job: string;
  summary: string;
  status: string;
  qtyLabel: string;
  sentMeta: string;
}

export const VERIF_QUEUE: VerifItem[] = [
  {
    id: "ani",
    name: "Ani Lestari",
    job: "Jahit Kemeja Linen",
    summary: "Lapor 120 pcs × Rp3.000 = Rp360.000",
    status: "Menunggu",
    qtyLabel: "120 pcs",
    sentMeta: "Dikirim hari ini pukul 14:20 WIB",
  },
  {
    id: "budi",
    name: "Budi Santoso",
    job: "Antar Paket Zona Barat",
    summary: "Lapor 64 paket × Rp4.000 = Rp256.000",
    status: "Menunggu",
    qtyLabel: "64 paket",
    sentMeta: "Dikirim hari ini pukul 13:05 WIB",
  },
  {
    id: "rina",
    name: "Rina Kusuma",
    job: "Edit Video Reels",
    summary: "Lapor 10 konten × Rp125.000 = Rp1.250.000",
    status: "Link Siap",
    qtyLabel: "10 konten",
    sentMeta: "Dikirim hari ini pukul 11:42 WIB",
  },
];

export const VERIF_DEFAULT = {
  accept: "115",
  note: "5 pcs jahitan kerah perlu dirapikan",
  banner: "Verifikasi disimpan! 115 pcs diterima (Rp345.000) masuk antrean payroll.",
} as const;

/* ----------------------------------- Laporan ----------------------------------- */

export const LAPORAN_TREND = [
  { month: "Jul", value: "38jt", height: 55, active: false },
  { month: "Agu", value: "41jt", height: 62, active: false },
  { month: "Sep", value: "44jt", height: 68, active: false },
  { month: "Okt", value: "46jt", height: 74, active: false },
  { month: "Nov", value: "49jt", height: 80, active: false },
  { month: "Des", value: "54jt", height: 92, active: true },
] as const;

export const LAPORAN_RANKING = [
  { rank: 1, name: "Ani Lestari", meta: "400 pcs diterima (98% lolos QC)", amount: "Rp1.485.000" },
  { rank: 2, name: "Rina Kusuma", meta: "22 konten selesai tepat waktu", amount: "Rp2.750.000" },
  { rank: 3, name: "Budi Santoso", meta: "280 paket terkirim", amount: "Rp1.120.000" },
] as const;

/* ----------------------------------- Payroll ----------------------------------- */

export interface PayrollPeriod {
  label: string;
  amount: string;
  meta: string;
  status: string;
  navy?: boolean;
}

export const PAYROLL_PERIODS: PayrollPeriod[] = [
  {
    label: "15–21 Des 2026 (Mingguan)",
    amount: "Rp26.646.000",
    meta: "143 pekerja · 2.057 job terverifikasi",
    status: "Siap Bayar",
    navy: true,
  },
  {
    label: "8–14 Des 2026 (Mingguan)",
    amount: "Rp27.591.600",
    meta: "138 pekerja · Lunas 14 Des",
    status: "Dibayar & Terkunci",
  },
  {
    label: "1–7 Des 2026 (Mingguan)",
    amount: "Rp25.410.000",
    meta: "134 pekerja · Lunas 7 Des",
    status: "Dibayar & Terkunci",
  },
];

export interface PayrollRow {
  worker: string;
  upah: string;
  bonus: string;
  bonusPositive?: boolean;
  potongan: string;
  potonganNegative?: boolean;
  kasbon: string;
  kasbonNegative?: boolean;
  net: string;
  paid: boolean;
}

export const PAYROLL_ROWS: PayrollRow[] = [
  {
    worker: "Ani Lestari",
    upah: "Rp1.485.000",
    bonus: "+Rp50.000",
    bonusPositive: true,
    potongan: "Rp0",
    kasbon: "-Rp100.000",
    kasbonNegative: true,
    net: "Rp1.435.000",
    paid: false,
  },
  {
    worker: "Rina Kusuma",
    upah: "Rp2.750.000",
    bonus: "+Rp150.000",
    bonusPositive: true,
    potongan: "Rp0",
    kasbon: "Rp0",
    net: "Rp2.900.000",
    paid: false,
  },
  {
    worker: "Budi Santoso",
    upah: "Rp1.120.000",
    bonus: "Rp0",
    potongan: "-Rp20.000",
    potonganNegative: true,
    kasbon: "-Rp50.000",
    kasbonNegative: true,
    net: "Rp1.050.000",
    paid: true,
  },
];

/* ------------------------------------ Tarif ------------------------------------ */

export interface TarifRow {
  job: string;
  unit: string;
  rate: string;
  special: string;
  specialNavy?: boolean;
  since: string;
  status: "Aktif" | "Terjadwal";
}

export const TARIFS: TarifRow[] = [
  {
    job: "Jahit Kemeja",
    unit: "per pcs",
    rate: "Rp3.000",
    special: "Ani Lestari: Rp3.500 (mulai Jan)",
    specialNavy: true,
    since: "1 Des 2026",
    status: "Aktif",
  },
  {
    job: "Edit Video Reels",
    unit: "per konten",
    rate: "Rp125.000",
    special: "—",
    since: "15 Nov 2026",
    status: "Aktif",
  },
  {
    job: "Antar Paket",
    unit: "per paket",
    rate: "Rp4.000",
    special: "Paket ke-51+: Rp4.500",
    specialNavy: true,
    since: "1 Jan 2027",
    status: "Terjadwal",
  },
];

/* ----------------------------------- Kalender ----------------------------------- */

export interface CalendarDay {
  day: number;
  event?: { label: string; tone: BadgeTone };
  highlighted?: boolean;
}

export const CALENDAR_DAYS: CalendarDay[] = [
  { day: 14, event: { label: "Gajian", tone: "success" } },
  { day: 15 },
  { day: 16 },
  { day: 17 },
  { day: 18, event: { label: "Deadline", tone: "warning" } },
  { day: 19 },
  { day: 20 },
  { day: 21, event: { label: "Tutup Buku", tone: "success" }, highlighted: true },
  { day: 22 },
  { day: 23 },
  { day: 24 },
  { day: 25 },
  { day: 26 },
  { day: 27 },
];

export const CALENDAR_AGENDA = [
  { title: "Tutup Buku Payroll", meta: "Hari ini · 21 Des 2026", tag: "Hari ini", tone: "navy" as BadgeTone },
  { title: "Deadline 10 Video Rina", meta: "Jumat · 25 Des 2026", tag: "Job", tone: "info" as BadgeTone },
  { title: "Tarif Baru Paket Berlaku", meta: "1 Jan 2027", tag: "Tarif", tone: "success" as BadgeTone },
];

/* ---------------------------------- Slip Gaji ---------------------------------- */

export interface SlipRow {
  label: string;
  qty: string;
  rate: string;
  subtotal: string;
  tone?: "success" | "danger";
}

export const SLIP = {
  business: "Konveksi Nusantara",
  number: "Slip Upah #UPH-2026-1221-014",
  period: "Periode 15–21 Desember 2026 · Ani Lestari",
  total: "Rp1.435.000",
} as const;

export const SLIP_ROWS: SlipRow[] = [
  { label: "Jahit Kemeja Linen", qty: "115 pcs (5 ditolak QC)", rate: "Rp3.000", subtotal: "Rp345.000" },
  { label: "Jahit Tunik Katun", qty: "285 pcs", rate: "Rp4.000", subtotal: "Rp1.140.000" },
  { label: "Bonus Target Mingguan", qty: "—", rate: "—", subtotal: "+Rp50.000", tone: "success" },
  { label: "Cicilan Kasbon", qty: "Sisa setelah potong: Rp100.000", rate: "—", subtotal: "-Rp100.000", tone: "danger" },
];

export const SLIP_FEEDBACK = {
  pdf: "Pratinjau PDF siap diunduh melalui menu Ekspor kanvas.",
  wa: "Tautan slip gaji berhasil disiapkan untuk WhatsApp Ani Lestari.",
} as const;

/* --------------------------------- Onboarding --------------------------------- */

export interface TemplateOption {
  id: string;
  icon: "scissors" | "video" | "package" | "sparkles";
  title: string;
  desc: string;
}

export const TEMPLATES: TemplateOption[] = [
  {
    id: "konveksi",
    icon: "scissors",
    title: "Konveksi",
    desc: "Potong, jahit, obras, pasang kancing · per pcs",
  },
  {
    id: "agensi",
    icon: "video",
    title: "Agensi Konten",
    desc: "Edit video, desain feed, copywriting · per konten",
  },
  {
    id: "kurir",
    icon: "package",
    title: "Kurir Lokal",
    desc: "Antar paket & resi foto serah terima · per paket",
  },
  {
    id: "kosong",
    icon: "sparkles",
    title: "Kosong",
    desc: "Susun jenis job dan satuan bebas dari awal",
  },
];

export const ONBOARDING_STEPS = [
  { id: 1, label: "1. Template Usaha" },
  { id: 2, label: "2. Job & Tarif" },
  { id: 3, label: "3. Undang Pekerja" },
] as const;

/* -------------------------------- Pekerja Mobile -------------------------------- */

export type MobileTab = "beranda" | "lapor" | "slip" | "profil";

export const MOBILE_TABS: { id: MobileTab; label: string }[] = [
  { id: "beranda", label: "Beranda" },
  { id: "lapor", label: "Lapor" },
  { id: "slip", label: "Slip" },
  { id: "profil", label: "Profil" },
];

export const MOBILE_TASKS = [
  {
    job: "Jahit Kemeja Linen",
    status: "Diverifikasi",
    tone: "success" as BadgeTone,
    meta: "115 pcs diterima · Rp345.000",
  },
  {
    job: "Jahit Tunik Katun",
    status: "Ditugaskan",
    tone: "warning" as BadgeTone,
    meta: "Target 100 pcs · Rp4.000/pcs",
  },
];
