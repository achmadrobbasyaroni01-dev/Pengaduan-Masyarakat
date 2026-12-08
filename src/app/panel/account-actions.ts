"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/action-result";
import { getCurrentProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const done = (message: string): ActionResult => ({ ok: true, message });
const fail = (message: string): ActionResult => ({ ok: false, message });

export async function updateOwnName(fd: FormData): Promise<ActionResult> {
  try {
    const profile = await getCurrentProfile();
    if (!profile) return fail("Sesi berakhir. Masuk lagi lewat /panel/login.");
    const name = String(fd.get("full_name") ?? "").trim();
    if (name.length < 3 || name.length > 100) return fail("Nama harus 3 sampai 100 karakter.");

    // Petugas tidak punya izin menulis ke tabel profiles, jadi lewat server dan hanya untuk barisnya sendiri.
    const admin = createAdminClient();
    const { error } = await admin.from("profiles").update({ full_name: name }).eq("id", profile.id);
    if (error) throw error;
    revalidatePath("/panel", "layout");
    return done("Nama diperbarui.");
  } catch (e) {
    console.error("updateOwnName gagal:", e);
    return fail("Terjadi gangguan di server. Coba lagi.");
  }
}

export async function changeOwnPassword(fd: FormData): Promise<ActionResult> {
  try {
    const current = String(fd.get("current") ?? "");
    const next = String(fd.get("next") ?? "");
    const confirm = String(fd.get("confirm") ?? "");
    if (!current || !next) return fail("Isi kata sandi saat ini dan kata sandi baru.");
    if (next.length < 8) return fail("Kata sandi baru minimal 8 karakter.");
    if (next !== confirm) return fail("Konfirmasi kata sandi tidak sama.");
    if (next === current) return fail("Kata sandi baru harus berbeda dari yang lama.");

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user?.email) return fail("Sesi berakhir. Masuk lagi lewat /panel/login.");

    // Verifikasi kata sandi lama sebelum mengganti.
    const check = await supabase.auth.signInWithPassword({ email: user.email, password: current });
    if (check.error) return fail("Kata sandi saat ini salah.");

    const { error } = await supabase.auth.updateUser({ password: next });
    if (error) return fail("Kata sandi belum bisa diganti. Coba kata sandi yang lebih kuat.");
    return done("Kata sandi diganti.");
  } catch (e) {
    console.error("changeOwnPassword gagal:", e);
    return fail("Terjadi gangguan di server. Coba lagi.");
  }
}
