/**
 * Helper tanggal & label Bahasa Indonesia (tanpa dependensi eksternal).
 * Semua tanggal ISO diperlakukan sebagai tanggal kalender murni (UTC),
 * bukan dikonversi mengikuti zona waktu server.
 */

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const MONTHS_LONG = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];
export const DAY_LABELS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidIsoDate(value: string): boolean {
  const m = ISO_RE.exec(value);
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

function parseIso(value: string): Date {
  const m = ISO_RE.exec(value);
  if (!m) throw new Error(`Tanggal tidak valid: ${value}`);
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
}

export function toIsoDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(iso: string, amount: number): string {
  const dt = parseIso(iso);
  dt.setUTCDate(dt.getUTCDate() + amount);
  return toIsoDate(dt);
}

export function diffDays(laterIso: string, earlierIso: string): number {
  return Math.round((parseIso(laterIso).getTime() - parseIso(earlierIso).getTime()) / 86_400_000);
}

/** Daftar tanggal inklusif dari start sampai end. */
export function eachDay(startIso: string, endIso: string): string[] {
  const result: string[] = [];
  const total = diffDays(endIso, startIso);
  for (let i = 0; i <= total; i++) result.push(addDays(startIso, i));
  return result;
}

/** "2026-12-21" → "21 Des 2026" */
export function formatDateShort(iso: string): string {
  const dt = parseIso(iso);
  return `${dt.getUTCDate()} ${MONTHS_SHORT[dt.getUTCMonth()]} ${dt.getUTCFullYear()}`;
}

/** "2026-12-21" → "21 Des" */
export function formatDayMonth(iso: string): string {
  const dt = parseIso(iso);
  return `${dt.getUTCDate()} ${MONTHS_SHORT[dt.getUTCMonth()]}`;
}

/** "2026-12-21" → "21 Desember 2026" */
export function formatDateLong(iso: string): string {
  const dt = parseIso(iso);
  return `${dt.getUTCDate()} ${MONTHS_LONG[dt.getUTCMonth()]} ${dt.getUTCFullYear()}`;
}

/** "2026-12-21" → "Sen" */
export function dayLabel(iso: string): string {
  return DAY_LABELS[parseIso(iso).getUTCDay()];
}

/** Senin pada minggu yang sama dengan tanggal tersebut. */
export function startOfWeekMonday(iso: string): string {
  const dow = parseIso(iso).getUTCDay(); // 0 = Minggu
  const offset = (dow + 6) % 7;
  return addDays(iso, -offset);
}

export function startOfMonth(iso: string): string {
  return `${iso.slice(0, 7)}-01`;
}

export function endOfMonth(iso: string): string {
  const dt = parseIso(iso);
  const last = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0));
  return toIsoDate(last);
}

/** Tanggal hari ini menurut zona waktu Asia/Jakarta (WIB). */
export function todayJakarta(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** "15 – 21 Desember 2026" (atau versi lintas bulan/tahun). */
export function formatPeriodLabel(startIso: string, endIso: string): string {
  const s = parseIso(startIso);
  const e = parseIso(endIso);
  const sd = s.getUTCDate();
  const ed = e.getUTCDate();
  const sm = s.getUTCMonth();
  const em = e.getUTCMonth();
  const sy = s.getUTCFullYear();
  const ey = e.getUTCFullYear();

  if (startIso === endIso) return formatDateLong(startIso);
  if (sy === ey && sm === em) {
    return `${sd} – ${ed} ${MONTHS_LONG[em]} ${ey}`;
  }
  if (sy === ey) {
    return `${sd} ${MONTHS_SHORT[sm]} – ${ed} ${MONTHS_SHORT[em]} ${ey}`;
  }
  return `${sd} ${MONTHS_SHORT[sm]} ${sy} – ${ed} ${MONTHS_SHORT[em]} ${ey}`;
}
