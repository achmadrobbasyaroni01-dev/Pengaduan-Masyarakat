import "server-only";
import { describeError } from "@/lib/log";
import { createAdminClient } from "@/lib/supabase/admin";
import { signPaths, withPhotos } from "@/lib/storage";
import { STATUSES, type ComplaintStatus } from "@/lib/status";

export const PAGE_SIZE = 10;

type Db = ReturnType<typeof createAdminClient>;

const LIST_COLUMNS = "public_ref, title, status, created_at, category:categories(name)";

async function countComplaints(db: Db, statuses?: ComplaintStatus[]) {
  let q = db
    .from("complaints")
    .select("id", { count: "exact", head: true })
    .eq("is_public", true);
  if (statuses) q = q.in("status", statuses);
  const { count, error } = await q;
  if (error) throw error;
  return count ?? 0;
}

export async function getPublicStats() {
  try {
    const db = createAdminClient();
    const [total, selesai, diproses, menunggu] = await Promise.all([
      countComplaints(db),
      countComplaints(db, ["selesai"]),
      countComplaints(db, [
        "diterima",
        "menunggu_penugasan",
        "menunggu_musyawarah",
        "menunggu_anggaran",
        "sedang_dikerjakan",
        "menunggu_validasi",
        "perlu_perbaikan",
      ]),
      countComplaints(db, ["menunggu_verifikasi", "sedang_diverifikasi"]),
    ]);
    return { total, selesai, diproses, menunggu };
  } catch (e) {
    console.error("getPublicStats gagal:", describeError(e));
    return { total: 0, selesai: 0, diproses: 0, menunggu: 0 };
  }
}

export async function getCategories(): Promise<{ id: string; name: string }[]> {
  try {
    const db = createAdminClient();
    const { data, error } = await db
      .from("categories")
      .select("id, name")
      .eq("is_active", true)
      .order("name");
    if (error) throw error;
    return data ?? [];
  } catch (e) {
    console.error("getCategories gagal:", describeError(e));
    return [];
  }
}

export async function listPublicComplaints(opts: {
  q?: string;
  category?: string;
  status?: string;
  page: number;
}) {
  try {
    const db = createAdminClient();
    const from = (opts.page - 1) * PAGE_SIZE;

    let query = db
      .from("complaints")
      .select(LIST_COLUMNS, { count: "exact" })
      .eq("is_public", true)
      .order("created_at", { ascending: false })
      .range(from, from + PAGE_SIZE - 1);

    if (opts.status && (STATUSES as readonly string[]).includes(opts.status)) {
      query = query.eq("status", opts.status);
    }
    if (opts.category && /^[0-9a-f-]{36}$/i.test(opts.category)) {
      query = query.eq("category_id", opts.category);
    }
    const q = opts.q?.replace(/[,()%*\\]/g, " ").trim();
    if (q) query = query.or(`title.ilike.%${q}%,public_ref.ilike.%${q}%`);

    const { data, count, error } = await query;
    if (error) throw error;
    return { rows: (data ?? []) as any[], total: count ?? 0 };
  } catch (e) {
    console.error("listPublicComplaints gagal:", describeError(e));
    return { rows: [] as any[], total: 0 };
  }
}

async function getPublicEvents(db: Db, complaintId: string) {
  const { data } = await db
    .from("complaint_events")
    .select("created_at, action, note, to_status")
    .eq("complaint_id", complaintId)
    .eq("is_public", true)
    .order("created_at", { ascending: true });
  return data ?? [];
}

/**
 * Aktivitas yang terlihat pemegang kode tiket: yang publik, ditambah catatan dan foto progres dari petugas.
 * Catatan internal admin tidak pernah ikut.
 */
async function getOwnerEvents(db: Db, complaintId: string) {
  const { data } = await db
    .from("complaint_events")
    .select("id, created_at, action, note, to_status, is_public, photo_paths")
    .eq("complaint_id", complaintId)
    .or("is_public.eq.true,owner_visible.eq.true")
    .order("created_at", { ascending: true });
  // Tautan foto berlaku 1 jam; halaman dibuat ulang tiap dibuka.
  return withPhotos((data ?? []) as any[], 3600);
}

/** Foto hasil yang dipilih admin, hanya setelah laporan selesai. */
async function getPublicResultPhotos(c: { status: string; public_photo_paths?: string[] | null }) {
  if (c.status !== "selesai") return [];
  return signPaths(c.public_photo_paths ?? [], 3600);
}

/** Detail untuk halaman publik /laporan/[ref]. Tidak memuat data pelapor. */
export async function getPublicComplaint(ref: string) {
  try {
    const db = createAdminClient();
    const { data: c } = await db
      .from("complaints")
      .select("id, public_ref, title, status, created_at, public_note, due_date, public_photo_paths, category:categories(name)")
      .eq("public_ref", ref)
      .eq("is_public", true)
      .maybeSingle();
    if (!c) return null;
    const [events, photos] = await Promise.all([getPublicEvents(db, c.id), getPublicResultPhotos(c)]);
    return { ...c, events, photos };
  } catch (e) {
    console.error("getPublicComplaint gagal:", describeError(e));
    return null;
  }
}

const TICKET_PATTERN = /^TKT-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/;

export function normalizeTicket(input: string): string {
  return input.trim().toUpperCase();
}

/** Pelacakan lewat kode tiket rahasia. Laporan yang disembunyikan dari daftar publik tetap bisa dilacak pemiliknya. */
export async function trackByTicket(input: string) {
  const code = normalizeTicket(input);
  if (!TICKET_PATTERN.test(code)) return null;
  try {
    const db = createAdminClient();
    const { data: c } = await db
      .from("complaints")
      .select(
        "id, public_ref, title, status, created_at, public_note, due_date, sla_verification_due, category:categories(name)",
      )
      .eq("ticket_code", code)
      .maybeSingle();
    if (!c) return null;
    const events = await getOwnerEvents(db, c.id);
    return { ...c, events };
  } catch (e) {
    console.error("trackByTicket gagal:", describeError(e));
    return null;
  }
}
