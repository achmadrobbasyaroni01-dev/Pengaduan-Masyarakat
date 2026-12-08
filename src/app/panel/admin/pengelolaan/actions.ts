"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { getCurrentProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type Db = Awaited<ReturnType<typeof createClient>>;
type Ctx = { db: Db; fd: FormData };

const done = (message: string): ActionResult => ({ ok: true, message });
const fail = (message: string): ActionResult => ({ ok: false, message });
const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
const isUuid = (v: string) => z.string().uuid().safeParse(v).success;
const isYmd = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const ACTIVE_TASKS = ["menunggu_penugasan", "sedang_dikerjakan", "perlu_perbaikan", "menunggu_validasi"];

async function run(fd: FormData, handler: (c: Ctx) => Promise<ActionResult>): Promise<ActionResult> {
  try {
    const profile = await getCurrentProfile();
    if (!profile || profile.role !== "admin") return fail("Sesi berakhir atau akses ditolak. Masuk lagi lewat /panel/login.");
    const db = await createClient();
    const result = await handler({ db, fd });
    if (result.ok) revalidatePath("/panel/admin/pengelolaan");
    return result;
  } catch (e) {
    console.error("Aksi pengelolaan gagal:", e);
    return fail("Terjadi gangguan di server. Coba lagi beberapa saat lagi.");
  }
}

// ------------------------------------------------------------ Akun petugas

export async function createStaff(fd: FormData) {
  return run(fd, async (c) => {
    const name = text(c.fd, "full_name");
    const email = text(c.fd, "email").toLowerCase();
    const password = String(c.fd.get("password") ?? "");
    const divisionId = text(c.fd, "division_id");

    if (name.length < 3) return fail("Nama minimal 3 karakter.");
    if (!isEmail(email)) return fail("Format email tidak valid.");
    if (password.length < 8) return fail("Kata sandi minimal 8 karakter.");
    if (divisionId && !isUuid(divisionId)) return fail("Divisi tidak valid.");

    const admin = createAdminClient();
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (error || !data?.user) {
      const msg = String(error?.message ?? "");
      return fail(/already|registered|exists/i.test(msg) ? "Email ini sudah terdaftar." : "Akun belum bisa dibuat. Periksa email dan kata sandi.");
    }

    const { error: pErr } = await admin.from("profiles").insert({
      id: data.user.id,
      full_name: name,
      role: "petugas",
      division_id: divisionId || null,
      is_active: true,
    });
    if (pErr) {
      await admin.auth.admin.deleteUser(data.user.id); // batalkan agar tidak ada akun tanpa profil
      console.error("Insert profil gagal:", pErr.message);
      return fail("Profil petugas gagal disimpan. Akun dibatalkan, coba lagi.");
    }
    return done(`Akun petugas ${name} dibuat.`);
  });
}

export async function updateStaff(fd: FormData) {
  return run(fd, async (c) => {
    const id = text(c.fd, "id");
    const name = text(c.fd, "full_name");
    const divisionId = text(c.fd, "division_id");
    if (!isUuid(id)) return fail("ID tidak valid.");
    if (name.length < 3) return fail("Nama minimal 3 karakter.");
    if (divisionId && !isUuid(divisionId)) return fail("Divisi tidak valid.");

    const { data, error } = await c.db
      .from("profiles")
      .update({ full_name: name, division_id: divisionId || null })
      .eq("id", id)
      .eq("role", "petugas")
      .select("id");
    if (error) throw error;
    if (!data?.length) return fail("Akun petugas tidak ditemukan.");
    return done("Data petugas diperbarui.");
  });
}

export async function setStaffActive(fd: FormData) {
  return run(fd, async (c) => {
    const id = text(c.fd, "id");
    const active = text(c.fd, "active") === "1";
    if (!isUuid(id)) return fail("ID tidak valid.");

    if (!active) {
      const { count } = await c.db
        .from("complaints")
        .select("id", { count: "exact", head: true })
        .eq("assigned_to", id)
        .in("status", ACTIVE_TASKS);
      if ((count ?? 0) > 0) {
        return fail(`Petugas ini masih memegang ${count} tugas aktif. Pindahkan penugasannya dulu sebelum menonaktifkan akun.`);
      }
    }
    const { data, error } = await c.db.from("profiles").update({ is_active: active }).eq("id", id).eq("role", "petugas").select("id");
    if (error) throw error;
    if (!data?.length) return fail("Akun petugas tidak ditemukan.");
    return done(active ? "Akun diaktifkan." : "Akun dinonaktifkan.");
  });
}

export async function resetStaffPassword(fd: FormData) {
  return run(fd, async (c) => {
    const id = text(c.fd, "id");
    const password = String(c.fd.get("password") ?? "");
    if (!isUuid(id)) return fail("ID tidak valid.");
    if (password.length < 8) return fail("Kata sandi baru minimal 8 karakter.");

    const { data: p } = await c.db.from("profiles").select("role").eq("id", id).maybeSingle();
    if (!p || p.role !== "petugas") return fail("Akun petugas tidak ditemukan.");

    const { error } = await createAdminClient().auth.admin.updateUserById(id, { password });
    if (error) return fail("Kata sandi belum bisa diganti. Coba kata sandi yang lebih kuat.");
    return done("Kata sandi petugas diganti. Beri tahu petugas yang bersangkutan.");
  });
}

// ------------------------------------------------------------------ Divisi

export async function addDivision(fd: FormData) {
  return run(fd, async (c) => {
    const name = text(c.fd, "name");
    if (name.length < 3) return fail("Nama divisi minimal 3 karakter.");
    const { error } = await c.db.from("divisions").insert({ name });
    if (error) return fail(error.code === "23505" ? "Nama divisi sudah ada." : "Divisi belum bisa disimpan.");
    return done("Divisi ditambahkan.");
  });
}

export async function renameDivision(fd: FormData) {
  return run(fd, async (c) => {
    const id = text(c.fd, "id");
    const name = text(c.fd, "name");
    if (!isUuid(id)) return fail("ID tidak valid.");
    if (name.length < 3) return fail("Nama divisi minimal 3 karakter.");
    const { error } = await c.db.from("divisions").update({ name }).eq("id", id);
    if (error) return fail(error.code === "23505" ? "Nama divisi sudah ada." : "Divisi belum bisa disimpan.");
    return done("Nama divisi diperbarui.");
  });
}

export async function deleteDivision(fd: FormData) {
  return run(fd, async (c) => {
    const id = text(c.fd, "id");
    if (!isUuid(id)) return fail("ID tidak valid.");
    const [staff, tasks] = await Promise.all([
      c.db.from("profiles").select("id", { count: "exact", head: true }).eq("division_id", id),
      c.db.from("complaints").select("id", { count: "exact", head: true }).eq("assigned_division_id", id),
    ]);
    if ((staff.count ?? 0) > 0 || (tasks.count ?? 0) > 0) {
      return fail(`Divisi masih dipakai oleh ${staff.count ?? 0} petugas dan ${tasks.count ?? 0} pengaduan, jadi tidak bisa dihapus.`);
    }
    const { error } = await c.db.from("divisions").delete().eq("id", id);
    if (error) throw error;
    return done("Divisi dihapus.");
  });
}

// ---------------------------------------------------------------- Kategori

export async function addCategory(fd: FormData) {
  return run(fd, async (c) => {
    const name = text(c.fd, "name");
    if (name.length < 3) return fail("Nama kategori minimal 3 karakter.");
    const { error } = await c.db.from("categories").insert({ name });
    if (error) return fail(error.code === "23505" ? "Nama kategori sudah ada." : "Kategori belum bisa disimpan.");
    return done("Kategori ditambahkan.");
  });
}

export async function renameCategory(fd: FormData) {
  return run(fd, async (c) => {
    const id = text(c.fd, "id");
    const name = text(c.fd, "name");
    if (!isUuid(id)) return fail("ID tidak valid.");
    if (name.length < 3) return fail("Nama kategori minimal 3 karakter.");
    const { error } = await c.db.from("categories").update({ name }).eq("id", id);
    if (error) return fail(error.code === "23505" ? "Nama kategori sudah ada." : "Kategori belum bisa disimpan.");
    return done("Nama kategori diperbarui.");
  });
}

export async function setCategoryActive(fd: FormData) {
  return run(fd, async (c) => {
    const id = text(c.fd, "id");
    const active = text(c.fd, "active") === "1";
    if (!isUuid(id)) return fail("ID tidak valid.");
    const { error } = await c.db.from("categories").update({ is_active: active }).eq("id", id);
    if (error) throw error;
    return done(active ? "Kategori ditampilkan di formulir." : "Kategori disembunyikan dari formulir.");
  });
}

// ------------------------------------------------------------ Hari libur

export async function addHoliday(fd: FormData) {
  return run(fd, async (c) => {
    const date = text(c.fd, "date");
    const name = text(c.fd, "name");
    if (!isYmd(date)) return fail("Isi tanggal yang valid.");
    if (name.length < 3) return fail("Nama hari libur minimal 3 karakter.");
    const { error } = await c.db.from("holidays").upsert({ date, name }, { onConflict: "date" });
    if (error) throw error;
    return done("Hari libur disimpan.");
  });
}

export async function deleteHoliday(fd: FormData) {
  return run(fd, async (c) => {
    const date = text(c.fd, "date");
    if (!isYmd(date)) return fail("Tanggal tidak valid.");
    const { error } = await c.db.from("holidays").delete().eq("date", date);
    if (error) throw error;
    return done("Hari libur dihapus.");
  });
}
