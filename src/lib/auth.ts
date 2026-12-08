import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Role = "admin" | "petugas";

export type Profile = {
  id: string;
  full_name: string;
  role: Role;
  is_active: boolean;
  division_id: string | null;
};

/** Profil pengguna yang sedang login, atau null bila belum login / akun nonaktif. */
export async function getCurrentProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("profiles")
    .select("id, full_name, role, is_active, division_id")
    .eq("id", user.id)
    .maybeSingle();

  if (!data || !data.is_active) return null;
  return data as Profile;
}

/** Dipakai di layout panel: arahkan ke login bila belum masuk, ke dashboard yang benar bila salah peran. */
export async function requireRole(role: Role): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/panel/login");
  if (profile.role !== role) redirect("/panel");
  return profile;
}
