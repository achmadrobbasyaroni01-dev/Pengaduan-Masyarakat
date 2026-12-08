import { todayWib } from "@/lib/sla";

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
}

/** Nama kategori dari hasil join Supabase (objek atau array berisi satu objek). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function categoryName(c: any): string {
  if (!c) return "-";
  return (Array.isArray(c) ? c[0]?.name : c.name) ?? "-";
}

/** Tanggal ringkas, contoh: 28 Nov 2026. */
export function formatDateShort(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
}

/** Selisih hari dari hari ini (WIB) ke tanggal YYYY-MM-DD. Negatif berarti sudah lewat. */
export function daysLeft(dueYmd: string, now: Date = new Date()): number {
  const a = Date.parse(`${todayWib(now)}T00:00:00Z`);
  const b = Date.parse(`${dueYmd.slice(0, 10)}T00:00:00Z`);
  return Math.round((b - a) / 86400000);
}

export function dueText(dueYmd: string): string {
  const d = daysLeft(dueYmd);
  if (d < 0) return `lewat ${-d} hari`;
  if (d === 0) return "hari ini";
  if (d === 1) return "besok";
  return `${d} hari lagi`;
}
