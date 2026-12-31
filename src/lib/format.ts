/**
 * Format angka & tanggal lokal Indonesia untuk tampilan frontend.
 */
const BULAN_PENDEK = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

const BULAN_PANJANG = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export function rupiah(value: number): string {
  const rounded = Math.round(Number(value) || 0);
  const sign = rounded < 0 ? "-" : "";
  return `${sign}Rp${Math.abs(rounded).toLocaleString("id-ID")}`;
}

export function formatNumber(value: number): string {
  return (Number(value) || 0).toLocaleString("id-ID");
}

/** "2026-12-01" -> "1 Des 2026" */
export function formatDateId(iso: string): string {
  const [year, month, day] = iso.slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return iso;
  return `${day} ${BULAN_PENDEK[month - 1] ?? month} ${year}`;
}

/** "2026-12-28", "2027-01-03" -> "28 Des 2026 – 3 Jan 2027" */
export function formatPeriodId(startIso: string, endIso: string): string {
  return `${formatDateId(startIso)} – ${formatDateId(endIso)}`;
}

/** "2026-12-31" -> "Kamis, 31 Desember 2026" */
export function formatDateLongId(iso: string): string {
  const [year, month, day] = iso.slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return iso;
  const date = new Date(Date.UTC(year, month - 1, day));
  const weekday = new Intl.DateTimeFormat("id-ID", { weekday: "long", timeZone: "UTC" }).format(date);
  return `${weekday}, ${day} ${BULAN_PANJANG[month - 1] ?? month} ${year}`;
}

/** Label bulan untuk input type="month" (YYYY-MM) -> "Desember 2026" */
export function formatMonthId(monthValue: string): string {
  const [year, month] = monthValue.split("-").map(Number);
  if (!year || !month) return monthValue;
  return `${BULAN_PANJANG[month - 1] ?? month} ${year}`;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** ISO date hari ini di zona Asia/Jakarta (YYYY-MM-DD). */
export function todayIsoJakarta(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function deltaLabel(pct: number): string {
  const value = Number(pct) || 0;
  const arrow = value >= 0 ? "↑" : "↓";
  return `${arrow} ${Math.abs(value)}%`;
}

export function downloadCsv(filename: string, rows: Array<Array<string | number>>): void {
  const csv = rows
    .map((row) =>
      row
        .map((cell) => {
          const text = String(cell ?? "");
          return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
        })
        .join(","),
    )
    .join("\r\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
