"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { getCurrentProfile, type Profile } from "@/lib/auth";
import { addBusinessDays, countBusinessDays, shiftDueDate, todayWib } from "@/lib/sla";
import { DUE_STATUSES, type ComplaintStatus } from "@/lib/status";
import { createClient } from "@/lib/supabase/server";

type Db = Awaited<ReturnType<typeof createClient>>;
type Ctx = { db: Db; profile: Profile; id: string; fd: FormData };

const STALE = "Status pengaduan sudah berubah. Muat ulang halaman, lalu coba lagi.";
const STANDARD_SLA_DAYS = 14;

const done = (message: string): ActionResult => ({ ok: true, message });
const fail = (message: string): ActionResult => ({ ok: false, message });
const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
const isUuid = (v: string) => z.string().uuid().safeParse(v).success;
const isYmd = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

/** Semua aksi lewat sini: cek peran admin, cek id, tangkap error, segarkan halaman. */
async function run(fd: FormData, handler: (c: Ctx) => Promise<ActionResult>): Promise<ActionResult> {
  try {
    const profile = await getCurrentProfile();
    if (!profile || profile.role !== "admin") {
      return fail("Sesi berakhir atau akses ditolak. Masuk lagi lewat /panel/login.");
    }
    const id = String(fd.get("id") ?? "");
    if (!isUuid(id)) return fail("ID pengaduan tidak valid.");

    const db = await createClient();
    const result = await handler({ db, profile, id, fd });
    if (result.ok) {
      revalidatePath(`/panel/admin/pengaduan/${id}`);
      revalidatePath("/panel/admin/pengaduan");
      revalidatePath("/panel/admin");
    }
    return result;
  } catch (e) {
    console.error("Aksi admin gagal:", e);
    return fail("Terjadi gangguan di server. Coba lagi beberapa saat lagi.");
  }
}

/** Ubah data hanya bila status masih seperti yang diharapkan (mencegah dua admin saling menimpa). */
async function change(c: Ctx, from: ComplaintStatus[], patch: Record<string, unknown>) {
  const { data, error } = await c.db
    .from("complaints")
    .update(patch)
    .eq("id", c.id)
    .in("status", from)
    .select("id");
  if (error) throw error;
  return (data?.length ?? 0) > 0;
}

async function log(
  c: Ctx,
  e: { action: string; note?: string | null; isPublic?: boolean },
) {
  const { error } = await c.db.from("complaint_events").insert({
    complaint_id: c.id,
    actor_id: c.profile.id,
    actor_label: c.profile.full_name,
    action: e.action,
    note: e.note ?? null,
    is_public: e.isPublic ?? false,
  });
  if (error) console.error("Gagal mencatat riwayat:", error.message);
}

async function loadHolidays(db: Db) {
  const { data } = await db.from("holidays").select("date");
  return new Set<string>((data ?? []).map((h: { date: unknown }) => String(h.date)));
}

// ---------------------------------------------------------------- Verifikasi

export async function startVerification(fd: FormData) {
  return run(fd, async (c) => {
    const ok = await change(c, ["menunggu_verifikasi"], { status: "sedang_diverifikasi" });
    return ok ? done("Verifikasi dimulai.") : fail(STALE);
  });
}

export async function acceptComplaint(fd: FormData) {
  return run(fd, async (c) => {
    const ok = await change(c, ["sedang_diverifikasi"], { status: "diterima" });
    if (!ok) return fail(STALE);
    await log(c, { action: "Keputusan verifikasi: diterima" });
    return done("Laporan diterima. Lanjut tentukan tingkat keparahan.");
  });
}

export async function rejectComplaint(fd: FormData) {
  return run(fd, async (c) => {
    const reason = text(c.fd, "reason");
    if (reason.length < 10) {
      return fail("Alasan penolakan minimal 10 karakter. Tulis alasan yang layak dibaca pelapor.");
    }
    const ok = await change(c, ["sedang_diverifikasi"], { status: "ditolak", public_note: reason });
    if (!ok) return fail(STALE);
    await log(c, { action: "Keputusan verifikasi: ditolak", note: reason });
    return done("Laporan ditolak. Alasan tampil di halaman pelacakan.");
  });
}

// ------------------------------------------------------------ Tingkat keparahan

export async function setSeverity(fd: FormData) {
  return run(fd, async (c) => {
    const severity = text(c.fd, "severity");
    const reason = text(c.fd, "reason");
    if (severity !== "ringan" && severity !== "berat") return fail("Pilih tingkat keparahan.");
    if (severity === "berat" && reason.length < 10) {
      return fail("Masalah berat wajib disertai alasan dan tenggat khusus (minimal 10 karakter).");
    }
    const ok = await change(c, ["diterima"], {
      severity,
      severity_reason: reason || null,
      status: "menunggu_penugasan",
    });
    if (!ok) return fail(STALE);
    await log(c, { action: `Tingkat keparahan: ${severity}`, note: reason || null });
    return done("Tingkat keparahan disimpan. Laporan siap ditugaskan.");
  });
}

// ----------------------------------------------- Musyawarah / anggaran (jeda SLA)

export async function holdComplaint(fd: FormData) {
  return run(fd, async (c) => {
    const kind = text(c.fd, "kind");
    const reason = text(c.fd, "reason");
    if (kind !== "musyawarah" && kind !== "anggaran") return fail("Pilih tahapan penundaan.");
    if (reason.length < 10) return fail("Tulis alasan penundaan, minimal 10 karakter.");

    const status: ComplaintStatus = kind === "anggaran" ? "menunggu_anggaran" : "menunggu_musyawarah";
    const ok = await change(c, ["menunggu_penugasan"], {
      status,
      sla_paused_at: new Date().toISOString(),
      sla_pause_reason: reason,
    });
    if (!ok) return fail(STALE);
    await log(c, { action: `SLA dijeda: menunggu ${kind}`, note: reason });
    return done("Laporan ditahan dan SLA dijeda.");
  });
}

export async function resumeComplaint(fd: FormData) {
  return run(fd, async (c) => {
    const { data: cur } = await c.db
      .from("complaints")
      .select("status, sla_paused_at, due_date")
      .eq("id", c.id)
      .maybeSingle();
    if (!cur || (cur.status !== "menunggu_musyawarah" && cur.status !== "menunggu_anggaran")) {
      return fail(STALE);
    }

    // Bila tenggat sudah ada, geser sebanyak hari kerja selama SLA dijeda.
    let newDue: string | null = cur.due_date;
    if (cur.due_date && cur.sla_paused_at) {
      const holidays = await loadHolidays(c.db);
      const days = countBusinessDays(new Date(cur.sla_paused_at), new Date(), holidays);
      if (days > 0) newDue = shiftDueDate(cur.due_date, days, holidays);
    }

    const ok = await change(c, ["menunggu_musyawarah", "menunggu_anggaran"], {
      status: "menunggu_penugasan",
      sla_paused_at: null,
      sla_pause_reason: null,
      due_date: newDue,
    });
    if (!ok) return fail(STALE);

    const parts = [text(c.fd, "note")];
    if (newDue !== cur.due_date) parts.push(`Tenggat bergeser dari ${cur.due_date} ke ${newDue}.`);
    await log(c, { action: "SLA dilanjutkan", note: parts.filter(Boolean).join("\n") || null });
    return done("Hambatan selesai dan SLA dilanjutkan.");
  });
}

// ----------------------------------------------------------------- Penugasan

export async function assignComplaint(fd: FormData) {
  return run(fd, async (c) => {
    const divisionId = text(c.fd, "division_id");
    const petugasId = text(c.fd, "petugas_id");
    const due = text(c.fd, "due_date");
    const instruction = text(c.fd, "instruction");

    if (!isUuid(divisionId)) return fail("Pilih divisi.");
    if (!isUuid(petugasId)) return fail("Pilih petugas.");
    if (!isYmd(due)) return fail("Isi tenggat dengan tanggal yang valid.");
    if (instruction.length < 5) return fail("Isi instruksi untuk petugas, minimal 5 karakter.");
    if (due < todayWib()) return fail("Tenggat tidak boleh di masa lalu.");

    const { data: cur } = await c.db
      .from("complaints")
      .select("status, severity, assigned_to")
      .eq("id", c.id)
      .maybeSingle();
    if (!cur || cur.status !== "menunggu_penugasan") return fail(STALE);
    if (!cur.severity) return fail("Tentukan tingkat keparahan terlebih dahulu.");

    if (cur.severity === "ringan") {
      const holidays = await loadHolidays(c.db);
      const latest = todayWib(addBusinessDays(new Date(), STANDARD_SLA_DAYS, holidays));
      if (due > latest) {
        return fail(`Masalah ringan maksimal ${STANDARD_SLA_DAYS} hari kerja sejak penugasan (paling lambat ${latest}).`);
      }
    }

    const [{ data: petugas }, { data: division }] = await Promise.all([
      c.db.from("profiles").select("id, full_name, role, is_active, division_id").eq("id", petugasId).maybeSingle(),
      c.db.from("divisions").select("id, name").eq("id", divisionId).maybeSingle(),
    ]);
    if (!petugas || petugas.role !== "petugas" || !petugas.is_active) return fail("Petugas tidak ditemukan atau tidak aktif.");
    if (!division) return fail("Divisi tidak ditemukan.");
    if (petugas.division_id && petugas.division_id !== divisionId) {
      return fail("Petugas ini terdaftar di divisi lain. Pilih divisi yang sama dengan petugas.");
    }

    const ok = await change(c, ["menunggu_penugasan"], {
      assigned_to: petugasId,
      assigned_division_id: divisionId,
      due_date: due,
      admin_instruction: instruction,
      assigned_at: new Date().toISOString(),
    });
    if (!ok) return fail(STALE);

    const again = !!cur.assigned_to;
    await log(c, {
      action: again ? `Penugasan diganti ke divisi ${division.name}` : `Laporan ditugaskan ke divisi ${division.name}`,
      isPublic: true,
    });
    await log(c, {
      action: `Penugasan: ${petugas.full_name}`,
      note: `Tenggat ${due}.\nInstruksi: ${instruction}`,
    });
    return done(`Ditugaskan kepada ${petugas.full_name}.`);
  });
}

export async function changeDueDate(fd: FormData) {
  return run(fd, async (c) => {
    const next = text(c.fd, "due_date");
    const reason = text(c.fd, "reason");
    if (!isYmd(next)) return fail("Isi tenggat baru dengan tanggal yang valid.");
    if (reason.length < 10) return fail("Tulis alasan perubahan tenggat, minimal 10 karakter.");

    const { data: cur } = await c.db.from("complaints").select("status, due_date").eq("id", c.id).maybeSingle();
    if (!cur || !cur.due_date || !DUE_STATUSES.includes(cur.status)) return fail(STALE);
    if (cur.due_date === next) return fail("Tenggat baru sama dengan tenggat sekarang.");

    const ok = await change(c, DUE_STATUSES, { due_date: next });
    if (!ok) return fail(STALE);
    await log(c, { action: "Tenggat diubah", note: `Dari ${cur.due_date} ke ${next}.\nAlasan: ${reason}` });
    return done("Tenggat diperbarui.");
  });
}

// ------------------------------------------------------------------ Validasi

export async function approveResult(fd: FormData) {
  return run(fd, async (c) => {
    const summary = text(c.fd, "summary");
    if (summary.length < 10) {
      return fail("Tulis ringkasan penyelesaian untuk pelapor, minimal 10 karakter.");
    }

    // Hanya foto milik laporan ini yang boleh dipilih tampil publik.
    const { data: row } = await c.db.from("complaints").select("result_paths").eq("id", c.id).maybeSingle();
    const allowed = new Set<string>((row?.result_paths ?? []) as string[]);
    const publicPhotos = [...new Set(c.fd.getAll("public_photos").map(String))].filter((p) => allowed.has(p));

    const ok = await change(c, ["menunggu_validasi"], {
      status: "selesai",
      public_note: summary,
      public_photo_paths: publicPhotos,
      resolved_at: new Date().toISOString(),
    });
    if (!ok) return fail(STALE);
    await log(c, {
      action: "Validasi: hasil disetujui",
      note: publicPhotos.length > 0 ? `${summary}\n\n(${publicPhotos.length} foto ditampilkan di publik)` : summary,
    });
    return done(
      publicPhotos.length > 0
        ? `Pengaduan selesai. Ringkasan dan ${publicPhotos.length} foto tampil di halaman publik.`
        : "Pengaduan selesai. Ringkasan tampil di halaman publik.",
    );
  });
}

export async function requestRevision(fd: FormData) {
  return run(fd, async (c) => {
    const note = text(c.fd, "note");
    if (note.length < 10) return fail("Jelaskan bagian yang perlu diperbaiki, minimal 10 karakter.");
    const ok = await change(c, ["menunggu_validasi"], { status: "perlu_perbaikan" });
    if (!ok) return fail(STALE);
    await log(c, { action: "Validasi: perlu perbaikan", note });
    return done("Dikembalikan ke petugas dengan catatan perbaikan.");
  });
}

// ------------------------------------------------------------------- Lainnya

export async function addInternalNote(fd: FormData) {
  return run(fd, async (c) => {
    const note = text(c.fd, "note");
    if (note.length < 3) return fail("Catatan terlalu pendek.");
    await log(c, { action: "Catatan internal", note });
    return done("Catatan disimpan.");
  });
}

export async function setVisibility(fd: FormData) {
  return run(fd, async (c) => {
    const show = text(c.fd, "visibility") === "show";
    const { data, error } = await c.db
      .from("complaints")
      .update({ is_public: show })
      .eq("id", c.id)
      .select("id");
    if (error) throw error;
    if (!data?.length) return fail("Pengaduan tidak ditemukan.");
    await log(c, { action: show ? "Ditampilkan di daftar publik" : "Disembunyikan dari daftar publik" });
    return done(show ? "Laporan tampil di daftar publik." : "Laporan disembunyikan dari daftar publik.");
  });
}
