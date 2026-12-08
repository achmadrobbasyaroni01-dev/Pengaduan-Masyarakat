import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/** Akun admin dan petugas beserta email-nya (email ada di Supabase Auth, bukan di tabel profiles). */
export async function listStaff() {
  const db = await createClient();
  const { data: profiles, error } = await db
    .from("profiles")
    .select("id, full_name, role, is_active, division_id, created_at, division:divisions(name)")
    .order("role", { ascending: true })
    .order("full_name", { ascending: true });
  if (error) console.error("listStaff gagal:", error.message);

  const emails = new Map<string, string>();
  try {
    const admin = createAdminClient();
    const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    for (const u of data?.users ?? []) emails.set(u.id, u.email ?? "");
  } catch (e) {
    console.error("listUsers gagal:", e);
  }

  // Jumlah tugas aktif per petugas
  const { data: tasks } = await db
    .from("complaints")
    .select("assigned_to")
    .in("status", ["menunggu_penugasan", "sedang_dikerjakan", "perlu_perbaikan", "menunggu_validasi"])
    .not("assigned_to", "is", null);
  const load = new Map<string, number>();
  for (const t of (tasks ?? []) as { assigned_to: string }[]) load.set(t.assigned_to, (load.get(t.assigned_to) ?? 0) + 1);

  return ((profiles ?? []) as any[]).map((p) => ({
    ...p,
    email: emails.get(p.id) ?? "",
    divisionName: Array.isArray(p.division) ? p.division[0]?.name : p.division?.name,
    activeTasks: load.get(p.id) ?? 0,
  }));
}

export async function listDivisions() {
  const db = await createClient();
  const [divisions, staff, complaints] = await Promise.all([
    db.from("divisions").select("id, name").order("name"),
    db.from("profiles").select("division_id").not("division_id", "is", null),
    db.from("complaints").select("assigned_division_id").not("assigned_division_id", "is", null),
  ]);
  const count = (rows: any[] | null, key: string) => {
    const m = new Map<string, number>();
    for (const r of rows ?? []) m.set(r[key], (m.get(r[key]) ?? 0) + 1);
    return m;
  };
  const staffCount = count(staff.data, "division_id");
  const complaintCount = count(complaints.data, "assigned_division_id");
  return ((divisions.data ?? []) as any[]).map((d) => ({
    ...d,
    staff: staffCount.get(d.id) ?? 0,
    complaints: complaintCount.get(d.id) ?? 0,
  }));
}

export async function listCategories() {
  const db = await createClient();
  const [cats, complaints] = await Promise.all([
    db.from("categories").select("id, name, is_active").order("name"),
    db.from("complaints").select("category_id"),
  ]);
  const m = new Map<string, number>();
  for (const r of (complaints.data ?? []) as { category_id: string }[]) m.set(r.category_id, (m.get(r.category_id) ?? 0) + 1);
  return ((cats.data ?? []) as any[]).map((c) => ({ ...c, complaints: m.get(c.id) ?? 0 }));
}

export async function listHolidays() {
  const db = await createClient();
  const { data, error } = await db.from("holidays").select("date, name").order("date", { ascending: false }).limit(300);
  if (error) console.error("listHolidays gagal:", error.message);
  return (data ?? []) as { date: string; name: string }[];
}

export async function listDivisionOptions() {
  const db = await createClient();
  const { data } = await db.from("divisions").select("id, name").order("name");
  return (data ?? []) as { id: string; name: string }[];
}
