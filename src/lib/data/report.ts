import "server-only";
import { createClient } from "@/lib/supabase/server";
import { todayWib } from "@/lib/sla";
import { STATUS_META, isLate, type ComplaintStatus } from "@/lib/status";

const YMD = /^\d{4}-\d{2}-\d{2}$/;

/** Rentang tanggal (WIB). Bawaan: 30 hari terakhir sampai hari ini. */
export function resolveRange(dari?: string, sampai?: string) {
  const today = todayWib();
  const end = sampai && YMD.test(sampai) ? sampai : today;
  const start =
    dari && YMD.test(dari)
      ? dari
      : todayWib(new Date(new Date(`${end}T12:00:00+07:00`).getTime() - 29 * 86400000));
  return { dari: start <= end ? start : end, sampai: end };
}

export async function fetchReportRows(dari: string, sampai: string) {
  const db = await createClient();
  const from = new Date(`${dari}T00:00:00+07:00`).toISOString();
  const to = new Date(new Date(`${sampai}T00:00:00+07:00`).getTime() + 86400000).toISOString();
  const { data, error } = await db
    .from("complaints")
    .select(
      "id, public_ref, title, status, severity, created_at, resolved_at, due_date, sla_verification_due, assigned_to, assigned_division_id, category:categories(name), division:divisions(name), petugas:profiles(full_name)",
    )
    .gte("created_at", from)
    .lt("created_at", to)
    .order("created_at", { ascending: false })
    .limit(5000);
  if (error) console.error("fetchReportRows gagal:", error.message);
  return (data ?? []) as any[];
}

const nameOf = (x: any) => (Array.isArray(x) ? x[0]?.name ?? x[0]?.full_name : x?.name ?? x?.full_name) as string | undefined;

type Group = { label: string; total: number; selesai: number; late: number; days: number[] };

function bump(map: Map<string, Group>, label: string, r: any, late: boolean) {
  const g = map.get(label) ?? { label, total: 0, selesai: 0, late: 0, days: [] };
  g.total++;
  if (r.status === "selesai") {
    g.selesai++;
    if (r.resolved_at) g.days.push((new Date(r.resolved_at).getTime() - new Date(r.created_at).getTime()) / 86400000);
  }
  if (late) g.late++;
  map.set(label, g);
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

export function summarize(rows: any[]) {
  const byStatus = new Map<string, number>();
  const byCategory = new Map<string, number>();
  const divisions = new Map<string, Group>();
  const staff = new Map<string, Group>();
  const resolvedDays: number[] = [];
  let late = 0;

  for (const r of rows) {
    const status = r.status as ComplaintStatus;
    byStatus.set(status, (byStatus.get(status) ?? 0) + 1);
    const cat = nameOf(r.category) ?? "Tanpa kategori";
    byCategory.set(cat, (byCategory.get(cat) ?? 0) + 1);

    const isLateNow = isLate({ status, due_date: r.due_date, sla_verification_due: r.sla_verification_due });
    if (isLateNow) late++;
    if (status === "selesai" && r.resolved_at) {
      resolvedDays.push((new Date(r.resolved_at).getTime() - new Date(r.created_at).getTime()) / 86400000);
    }
    const div = nameOf(r.division);
    if (div) bump(divisions, div, r, isLateNow);
    const pt = nameOf(r.petugas);
    if (pt) bump(staff, pt, r, isLateNow);
  }

  const finish = (m: Map<string, Group>) =>
    [...m.values()]
      .map((g) => ({ ...g, avgDays: avg(g.days) }))
      .sort((a, b) => b.total - a.total);

  return {
    total: rows.length,
    selesai: byStatus.get("selesai") ?? 0,
    ditolak: byStatus.get("ditolak") ?? 0,
    late,
    avgDays: avg(resolvedDays),
    byStatus: [...byStatus.entries()]
      .map(([k, v]) => ({ label: STATUS_META[k as ComplaintStatus]?.label ?? k, value: v }))
      .sort((a, b) => b.value - a.value),
    byCategory: [...byCategory.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value),
    divisions: finish(divisions),
    staff: finish(staff),
  };
}

function csvCell(v: unknown) {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV tanpa data pelapor dan tanpa kode tiket. Diawali BOM agar Excel membaca UTF-8. */
export function toCsv(rows: any[]) {
  const head = [
    "Nomor", "Tanggal masuk", "Judul", "Kategori", "Status", "Tingkat", "Divisi", "Petugas",
    "Tenggat", "Tanggal selesai", "Terlambat",
  ];
  const fmt = (iso?: string | null) =>
    iso ? new Intl.DateTimeFormat("sv-SE", { dateStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(iso)) : "";
  const lines = rows.map((r) => {
    const status = r.status as ComplaintStatus;
    return [
      r.public_ref,
      fmt(r.created_at),
      r.title,
      nameOf(r.category) ?? "",
      STATUS_META[status]?.label ?? status,
      r.severity ?? "",
      nameOf(r.division) ?? "",
      nameOf(r.petugas) ?? "",
      r.due_date ?? "",
      fmt(r.resolved_at),
      isLate({ status, due_date: r.due_date, sla_verification_due: r.sla_verification_due }) ? "Ya" : "Tidak",
    ]
      .map(csvCell)
      .join(",");
  });
  return "\uFEFF" + [head.join(","), ...lines].join("\r\n");
}
