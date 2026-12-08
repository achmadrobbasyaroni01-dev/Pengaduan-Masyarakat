import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Klien dengan service role: MELEWATI Row Level Security.
 * Hanya boleh dipakai di server (file ini tidak bisa diimpor dari komponen klien).
 * Dipakai untuk: menerima pengaduan dari warga tanpa akun, dan membaca data publik.
 */
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
