import { createClient } from "@/lib/supabase/server";
import {
  ADMIN_TABS,
  ASSIGN_STATUSES,
  DUE_STATUSES,
  VERIFY_STATUSES,
  type ComplaintStatus,
} from "@/lib/status";
import { todayWib } from "@/lib/sla";
import type { SortState } from "@/lib/sort";

type Db = Awaited<ReturnType<typeof createClient>>;

export const ADMIN_PAGE_SIZE = 15;

const ADMIN_COLUMNS =
  "id, public_ref, title, status, reporter_name, reporter_phone, created_at, due_date, sla_verification_due, category:categories(name)";

async function countStatuses(db: Db, statuses: ComplaintStatus[]) {
  const { count, error } = await db
    .from("complaints")
    .select("id", { count: "exact", head: true })
    .in("status", statuses);
  if (error) console.error("countStatuses gagal:", error.message);
  return count ?? 0;
}

export async function getAdminSummary() {
  const db = await createClient();
  const [verifikasi, penugasan, proses, validasi, selesai] = await Promise.all([
    countStatuses(db, VERIFY_STATUSES),
    countStatuses(db, ASSIGN_STATUSES),
    countStatuses(db, ["sedang_dikerjakan", "perlu_perbaikan"]),
    countStatuses(db, ["menunggu_validasi"]),
    countStatuses(db, ["selesai"]),
  ]);
  return { verifikasi, penugasan, proses, validasi, selesai };
}

export async function getLateComplaints() {
  const db = await createClient();
  const [a, b] = await Promise.all([
    db
      .from("complaints")
      .select(ADMIN_COLUMNS)
      .in("status", VERIFY_STATUSES)
      .lt("sla_verification_due", new Date().toISOString())
      .order("sla_verification_due", { ascending: true })
      .limit(20),
    db
      .from("complaints")
      .select(ADMIN_COLUMNS)
      .in("status", DUE_STATUSES)
      .lt("due_date", todayWib())
      .order("due_date", { ascending: true })
      .limit(20),
  ]);
  return [...(a.data ?? []), ...(b.data ?? [])] as any[];
}

export async function getRecentComplaints(limit = 8) {
  const db = await createClient();
  const { data } = await db
    .from("complaints")
    .select(ADMIN_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as any[];
}

/** Kolom yang bisa diurutkan di daftar admin -> kolom database. Status memakai peringkat alur kerja. */
const ADMIN_SORT_COLUMNS: Record<string, string> = {
  nomor: "public_ref",
  pengaduan: "title",
  pelapor: "reporter_name",
  masuk: "created_at",
  status: "status_rank",
};
export const ADMIN_SORT_KEYS = Object.keys(ADMIN_SORT_COLUMNS);

export async function listAdminComplaints(tabKey: string, page: number, search: string | undefined, sort: SortState) {
  const db = await createClient();
  const tab = ADMIN_TABS.find((t) => t.key === tabKey) ?? ADMIN_TABS[0];
  const from = (page - 1) * ADMIN_PAGE_SIZE;
  const column = ADMIN_SORT_COLUMNS[sort.key] ?? "created_at";

  let query = db
    .from("complaints")
    .select(ADMIN_COLUMNS, { count: "exact" })
    .order(column, { ascending: sort.dir === "asc" })
    .order("created_at", { ascending: false })
    .order("id")
    .range(from, from + ADMIN_PAGE_SIZE - 1);
  if (tab.statuses) query = query.in("status", tab.statuses);
  const q = search?.replace(/[,()%*\\]/g, " ").trim();
  if (q) query = query.or(`title.ilike.%${q}%,public_ref.ilike.%${q}%,reporter_name.ilike.%${q}%`);

  const { data, count, error } = await query;
  if (error) console.error("listAdminComplaints gagal:", error.message);
  return { rows: (data ?? []) as any[], total: count ?? 0, tab };
}

/** Jumlah pengaduan per pilihan status (untuk dropdown filter). */
export async function getAdminTabCounts() {
  const db = await createClient();
  const entries = await Promise.all(
    ADMIN_TABS.map(async (t) => {
      if (!t.statuses) {
        const { count } = await db.from("complaints").select("id", { count: "exact", head: true });
        return [t.key, count ?? 0] as const;
      }
      return [t.key, await countStatuses(db, t.statuses)] as const;
    }),
  );
  return Object.fromEntries(entries) as Record<string, number>;
}

/** Tugas milik petugas. Sengaja tidak memilih data kontak pelapor. */
export async function listPetugasTasks(userId: string) {
  const db = await createClient();
  const { data, error } = await db
    .from("complaints")
    .select(
      "id, public_ref, title, status, location_text, due_date, admin_instruction, created_at, category:categories(name)",
    )
    .eq("assigned_to", userId)
    .order("due_date", { ascending: true, nullsFirst: false });
  if (error) console.error("listPetugasTasks gagal:", error.message);
  return (data ?? []) as any[];
}

/** Aktivitas terbaru lintas pengaduan, untuk dashboard admin. */
export async function getRecentActivity(limit = 8) {
  const db = await createClient();
  const { data, error } = await db
    .from("complaint_events")
    .select("id, created_at, actor_label, action, note, complaint_id, complaint:complaints(public_ref, title)")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) console.error("getRecentActivity gagal:", error.message);
  return (data ?? []) as any[];
}

/** Jumlah pengaduan masuk per bulan (WIB) untuk beberapa bulan terakhir. */
export async function getMonthlyIntake(months = 6) {
  const db = await createClient();
  const nowWib = new Date(Date.now() + 7 * 3600 * 1000);
  const start = new Date(Date.UTC(nowWib.getUTCFullYear(), nowWib.getUTCMonth() - (months - 1), 1) - 7 * 3600 * 1000);
  const { data, error } = await db
    .from("complaints")
    .select("created_at")
    .gte("created_at", start.toISOString())
    .limit(5000);
  if (error) console.error("getMonthlyIntake gagal:", error.message);

  const buckets: { key: string; label: string; value: number }[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(nowWib.getUTCFullYear(), nowWib.getUTCMonth() - i, 1));
    buckets.push({
      key: d.toISOString().slice(0, 7),
      label: new Intl.DateTimeFormat("id-ID", { month: "short", year: "2-digit", timeZone: "UTC" }).format(d),
      value: 0,
    });
  }
  for (const r of (data ?? []) as { created_at: string }[]) {
    const key = new Date(new Date(r.created_at).getTime() + 7 * 3600 * 1000).toISOString().slice(0, 7);
    const b = buckets.find((x) => x.key === key);
    if (b) b.value++;
  }
  return buckets;
}
