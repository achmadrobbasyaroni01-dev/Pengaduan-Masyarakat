const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

function toWib(d: Date): Date {
  return new Date(d.getTime() + WIB_OFFSET_MS);
}

/** Tanggal hari ini (WIB) dalam format YYYY-MM-DD. */
export function todayWib(now: Date = new Date()): string {
  return toWib(now).toISOString().slice(0, 10);
}

/**
 * Menambah hari kerja (Senin-Jumat, WIB), melewati hari libur dari tabel `holidays`.
 * `holidays` berisi tanggal format YYYY-MM-DD.
 */
export function addBusinessDays(start: Date, days: number, holidays: Set<string>): Date {
  let d = new Date(start);
  let added = 0;
  while (added < days) {
    d = new Date(d.getTime() + 24 * 60 * 60 * 1000);
    const wib = toWib(d);
    const dow = wib.getUTCDay();
    const ymd = wib.toISOString().slice(0, 10);
    if (dow === 0 || dow === 6 || holidays.has(ymd)) continue;
    added++;
  }
  return d;
}

/** Alias agar maksudnya jelas saat dipakai untuk memformat tanggal WIB. */
export const ymdWib = todayWib;

/** Jumlah hari kerja yang terlewati dalam (from, to], mengikuti kalender WIB. */
export function countBusinessDays(from: Date, to: Date, holidays: Set<string>): number {
  const DAY = 24 * 60 * 60 * 1000;
  let count = 0;
  let d = new Date(from.getTime());
  for (;;) {
    d = new Date(d.getTime() + DAY);
    if (d.getTime() > to.getTime()) break;
    const wib = toWib(d);
    const dow = wib.getUTCDay();
    if (dow !== 0 && dow !== 6 && !holidays.has(wib.toISOString().slice(0, 10))) count++;
  }
  return count;
}

/** Menggeser tenggat (YYYY-MM-DD) sebanyak `days` hari kerja. */
export function shiftDueDate(dueYmd: string, days: number, holidays: Set<string>): string {
  const base = new Date(`${dueYmd}T12:00:00+07:00`);
  return todayWib(addBusinessDays(base, days, holidays));
}
