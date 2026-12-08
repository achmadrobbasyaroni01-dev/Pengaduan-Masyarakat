import "server-only";
import { createClient } from "@/lib/supabase/server";
import { signPaths, withPhotos, type SignedPhoto } from "@/lib/storage";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type PhotoCandidate = SignedPhoto & { source: "hasil" | "progres" };

/** Detail lengkap untuk admin. Panggil hanya setelah memastikan peran admin. */
export async function getAdminComplaint(id: string) {
  if (!UUID.test(id)) return null;
  const db = await createClient();

  const { data: complaint, error } = await db
    .from("complaints")
    .select("*, category:categories(name), division:divisions(name), petugas:profiles(full_name)")
    .eq("id", id)
    .maybeSingle();
  if (error) console.error("getAdminComplaint gagal:", error.message);
  if (!complaint) return null;

  const { data: rawEvents } = await db
    .from("complaint_events")
    .select("id, created_at, actor_label, action, note, is_public, owner_visible, photo_paths")
    .eq("complaint_id", id)
    .order("created_at", { ascending: true });

  // Foto ada di bucket privat: tautan bertanda tangan berlaku 10 menit.
  const events = await withPhotos((rawEvents ?? []) as any[]);

  // Foto lama yang belum terikat ke aktivitas apa pun.
  const inEvents = new Set(events.flatMap((e) => (e.photo_paths ?? []) as string[]));
  const orphanPaths = ((complaint.result_paths ?? []) as string[]).filter((p) => !inEvents.has(p));

  const [photos, workPhotos] = await Promise.all([signPaths(complaint.evidence_paths ?? []), signPaths(orphanPaths)]);

  // Calon foto publik saat menyetujui: foto dari kiriman hasil lebih dulu, lalu foto progres.
  const seen = new Set<string>();
  const candidates: PhotoCandidate[] = [];
  const add = (list: SignedPhoto[], source: PhotoCandidate["source"]) => {
    for (const p of list) {
      if (seen.has(p.path)) continue;
      seen.add(p.path);
      candidates.push({ ...p, source });
    }
  };
  add(events.filter((e) => e.action === "Hasil dikirim untuk validasi").flatMap((e) => e.photos), "hasil");
  add(events.filter((e) => e.action === "Catatan progres").flatMap((e) => e.photos), "progres");
  add(workPhotos, "progres");

  return { complaint, events, photos, workPhotos, candidates };
}

export async function getAssignmentOptions() {
  const db = await createClient();
  const [divisions, petugas, holidays] = await Promise.all([
    db.from("divisions").select("id, name").order("name"),
    db
      .from("profiles")
      .select("id, full_name, division_id")
      .eq("role", "petugas")
      .eq("is_active", true)
      .order("full_name"),
    db.from("holidays").select("date"),
  ]);
  return {
    divisions: (divisions.data ?? []) as { id: string; name: string }[],
    petugas: (petugas.data ?? []) as { id: string; full_name: string; division_id: string | null }[],
    holidays: new Set<string>((holidays.data ?? []).map((h: { date: unknown }) => String(h.date))),
  };
}
