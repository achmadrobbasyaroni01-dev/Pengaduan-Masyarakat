/**
 * Kunci publik Supabase. Dashboard terbaru menamainya "publishable key"
 * (NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY); nama lama "anon key" tetap didukung.
 * Ditulis literal agar Next.js bisa menyisipkannya juga di middleware.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
export const SUPABASE_PUBLIC_KEY = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)!;
