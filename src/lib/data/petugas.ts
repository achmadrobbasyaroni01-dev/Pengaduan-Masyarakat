import "server-only";
import { createClient } from "@/lib/supabase/server";
import { signPaths, withPhotos } from "@/lib/storage";
import type { SortState } from "@/lib/sort";
import { PETUGAS_TABS, isLate, statusRank, type ComplaintStatus } from "@/lib/status";

const TASK_COLUMNS =
  "id, public_ref, title, status, severity, location_text, due_date, admin_instruction, created_at, assigned_at, category_name, division_name";

export const PETUGAS_SORT_KEYS = ["nomor", "tugas", "tenggat", "status"];

/** Daftar tugas aktif milik petugas yang login (lewat view petugas_tasks, tanpa data pelapor). */
export async function listTasks(tabKey: string, sort: SortState) {
  const db = await createClient();
  const tab = PETUGAS_TABS.find((t) => t.key === tabKey) ?? PETUGAS_TABS[0];
  const { data, error } = await db
    .from("petugas_tasks")
    .select(TASK_COLUMNS)
    .in("status", PETUGAS_TABS[0].statuses)
    .order("due_date", { ascending: true, nullsFirst: false });
  if (error) console.error("listTasks gagal:", error.message);
  const all = (data ?? []) as any[];

  const counts = Object.fromEntries(
    PETUGAS_TABS.map((t) => [t.key, all.filter((r) => t.statuses.includes(r.status)).length]),
  ) as Record<string, number>;

  const dir = sort.dir === "asc" ? 1 : -1;
  const text = (a: string, b: string) => a.localeCompare(b, "id");
  const rows = all
    .filter((r) => tab.statuses.includes(r.status))
    .sort((a, b) => {
      let c = 0;
      if (sort.key === "nomor") c = text(a.public_ref, b.public_ref);
      else if (sort.key === "tugas") c = text(a.title, b.title);
      else if (sort.key === "status") c = statusRank(a.status) - statusRank(b.status);
      else {
        // tenggat: yang belum punya tenggat selalu di akhir
        if (!a.due_date && !b.due_date) return 0;
        if (!a.due_date) return 1;
        if (!b.due_date) return -1;
        c = a.due_date < b.due_date ? -1 : a.due_date > b.due_date ? 1 : 0;
      }
      return c * dir;
    });
  return { rows, tab, counts };
}

export async function getTaskOverview() {
  const db = await createClient();
  const { data, error } = await db
    .from("petugas_tasks")
    .select(TASK_COLUMNS)
    .in("status", PETUGAS_TABS[0].statuses)
    .order("due_date", { ascending: true, nullsFirst: false });
  if (error) console.error("getTaskOverview gagal:", error.message);
  const rows = (data ?? []) as any[];

  const count = (s: ComplaintStatus) => rows.filter((r) => r.status === s).length;
  const late = rows.filter((r) => isLate({ status: r.status, due_date: r.due_date }));
  const soon = rows.filter((r) => {
    if (!r.due_date || isLate({ status: r.status, due_date: r.due_date })) return false;
    const days = (new Date(`${r.due_date}T23:59:00+07:00`).getTime() - Date.now()) / 86400000;
    return days <= 2 && r.status !== "menunggu_validasi";
  });

  return {
    baru: count("menunggu_penugasan"),
    proses: count("sedang_dikerjakan"),
    perbaikan: count("perlu_perbaikan"),
    validasi: count("menunggu_validasi"),
    late,
    soon,
    latest: rows.slice().sort((a, b) => String(b.assigned_at ?? b.created_at).localeCompare(String(a.assigned_at ?? a.created_at))).slice(0, 5),
  };
}

/** Riwayat: tugas yang sudah selesai, dengan filter tanggal selesai (YYYY-MM-DD, WIB). */
export async function listHistory(dari?: string, sampai?: string) {
  const db = await createClient();
  let q = db
    .from("petugas_tasks")
    .select(`${TASK_COLUMNS}, resolved_at`)
    .eq("status", "selesai")
    .order("resolved_at", { ascending: false })
    .limit(200);
  if (dari && /^\d{4}-\d{2}-\d{2}$/.test(dari)) q = q.gte("resolved_at", new Date(`${dari}T00:00:00+07:00`).toISOString());
  if (sampai && /^\d{4}-\d{2}-\d{2}$/.test(sampai)) {
    q = q.lt("resolved_at", new Date(new Date(`${sampai}T00:00:00+07:00`).getTime() + 86400000).toISOString());
  }
  const { data, error } = await q;
  if (error) console.error("listHistory gagal:", error.message);
  return (data ?? []) as any[];
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Detail satu tugas. Baris hanya muncul bila memang ditugaskan kepada petugas yang login. */
export async function getTask(id: string) {
  if (!UUID.test(id)) return null;
  const db = await createClient();
  const { data: task, error } = await db.from("petugas_tasks").select("*").eq("id", id).maybeSingle();
  if (error) console.error("getTask gagal:", error.message);
  if (!task) return null;

  const { data: rawEvents } = await db
    .from("petugas_task_events")
    .select("id, created_at, actor_label, action, note, is_public, owner_visible, photo_paths")
    .eq("complaint_id", id)
    .order("created_at", { ascending: true });
  const events = await withPhotos((rawEvents ?? []) as any[]);

  // Foto lama yang belum terikat ke aktivitas apa pun.
  const inEvents = new Set(events.flatMap((e) => (e.photo_paths ?? []) as string[]));
  const orphanPaths = ((task.result_paths ?? []) as string[]).filter((p) => !inEvents.has(p));

  const [evidence, work] = await Promise.all([signPaths(task.evidence_paths ?? []), signPaths(orphanPaths)]);
  return { task, events, evidence, work };
}
