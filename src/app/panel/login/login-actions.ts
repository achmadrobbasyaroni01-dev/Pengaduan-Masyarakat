"use server";

import { redirect } from "next/navigation";
import { describeError } from "@/lib/log";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { error?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Isi email dan kata sandi." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: "Email atau kata sandi salah." };

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", data.user.id)
    .maybeSingle();

  // Gagal membaca tabel (mis. izin tabel belum diberikan): bukan salah pengguna.
  if (profileError) {
    console.error("Login: profil tidak bisa dibaca:", describeError(profileError));
    await supabase.auth.signOut();
    return { error: "Berhasil masuk, tetapi data profil tidak bisa dibaca dari database. Lihat pesan di terminal server." };
  }

  if (!profile) {
    await supabase.auth.signOut();
    return { error: "Akun ini belum punya profil admin atau petugas. Hubungi admin desa." };
  }

  if (!profile.is_active) {
    await supabase.auth.signOut();
    return { error: "Akun ini sudah dinonaktifkan. Hubungi admin desa." };
  }

  redirect(profile.role === "admin" ? "/panel/admin" : "/panel/petugas");
}
