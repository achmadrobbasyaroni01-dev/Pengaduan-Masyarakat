import { NextResponse } from "next/server";
import { describeError } from "@/lib/log";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

function keyKind(v: string | undefined) {
  if (!v) return "kosong";
  if (v.startsWith("sb_secret_")) return "sb_secret (kunci baru)";
  if (v.startsWith("sb_publishable_")) return "sb_publishable (kunci baru)";
  if (v.startsWith("eyJ")) return "JWT (kunci lama)";
  return "format tidak dikenal";
}

/** Diagnosis koneksi Supabase. Hanya aktif saat development. Tidak pernah menampilkan isi kunci. */
export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ message: "Dinonaktifkan di production." }, { status: 404 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  const env = {
    url: url ? new URL(url).host : "kosong",
    urlMasihPlaceholder: !!url && url.includes("ISI-PROJECT-REF"),
    kunciPublik: keyKind(publicKey),
    kunciRahasia: keyKind(serviceKey),
  };

  let query: Record<string, unknown>;
  try {
    const db = createAdminClient();
    const t0 = Date.now();
    const { data, error, status } = await db.from("categories").select("id, name").limit(3);
    query = { berhasil: !error, httpStatus: status, ms: Date.now() - t0, jumlahBaris: data?.length ?? 0, error: error ? describeError(error) : null };
  } catch (e) {
    query = { berhasil: false, error: describeError(e) };
  }

  const err = String(query.error ?? "");
  let diagnosis = "Koneksi dan query berhasil.";
  if (!query.berhasil) {
    if (!url || !serviceKey || env.urlMasihPlaceholder) {
      diagnosis = "Variabel .env.local belum terbaca atau masih berisi contoh. Pastikan file ada di folder utama project, lalu hentikan dan jalankan ulang npm run dev.";
    } else if (/fetch failed|ENOTFOUND|ETIMEDOUT|ECONNREFUSED|ECONNRESET|UND_ERR|EAI_AGAIN/i.test(err)) {
      diagnosis = "Server Next.js tidak bisa menjangkau Supabase (jaringan atau DNS). Coba ganti DNS komputer ke 1.1.1.1 atau 8.8.8.8, pindah jaringan (misalnya hotspot ponsel), atau pakai VPN.";
    } else if (/invalid api key|jwt|apikey|unauthorized|401/i.test(err)) {
      diagnosis = "Kunci ditolak. Salin ulang secret key dari Project Settings > API Keys. Bila masih gagal, perbarui paket: npm install @supabase/supabase-js@latest";
    } else if (/permission denied/i.test(err)) {
      diagnosis = "Role service_role belum punya izin ke tabel. Jalankan di SQL Editor: grant all on all tables in schema public to service_role;";
    } else if (/does not exist|PGRST205|schema cache|42P01/i.test(err)) {
      diagnosis = "Tabel tidak ditemukan. Pastikan file SQL sudah dijalankan di proyek Supabase yang sama dengan URL di .env.local.";
    } else {
      diagnosis = "Gagal dengan pesan di atas. Salin isi halaman ini ke chat agar bisa dianalisis.";
    }
  }

  return NextResponse.json({ env, query, diagnosis }, { status: 200 });
}
