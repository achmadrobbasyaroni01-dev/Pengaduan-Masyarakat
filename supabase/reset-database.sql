-- =====================================================================
--  RESET DATABASE: MENGHAPUS SEMUA OBJEK YANG DIBUAT OLEH PROJECT INI
--
--  PERINGATAN: SEMUA DATA HILANG PERMANEN dan tidak bisa dikembalikan
--  (pengaduan, riwayat, profil admin/petugas, kategori, divisi, hari libur).
--  Pastikan memang ingin mulai dari nol.
--
--  Yang TIDAK dihapus:
--    - Akun login di Authentication > Users (hapus manual di dashboard bila perlu)
--    - Bucket foto "bukti-pengaduan" (Supabase melarang menghapusnya lewat SQL;
--      hapus lewat dashboard: Storage > bukti-pengaduan > Delete bucket)
--    - Schema bawaan Supabase (auth, storage, dan lain-lain)
--
--  Setelah ini jalankan supabase/setup-lengkap.sql untuk membuat ulang semuanya.
-- =====================================================================

-- Tabel (otomatis membuang trigger, index, dan policy RLS miliknya)
drop table if exists public.complaint_events cascade;
drop table if exists public.complaints       cascade;
drop table if exists public.profiles         cascade;
drop table if exists public.holidays         cascade;
drop table if exists public.categories       cascade;
drop table if exists public.divisions        cascade;

-- Fungsi
drop function if exists public.log_status_change()   cascade;
drop function if exists public.set_updated_at()      cascade;
drop function if exists public.current_user_role()   cascade;
drop function if exists public.generate_ticket_code() cascade;
drop function if exists public.generate_public_ref()  cascade;
drop function if exists public.status_rank(public.complaint_status) cascade;

-- Sequence
drop sequence if exists public.complaint_ref_seq;

-- Tipe enum
drop type if exists public.complaint_status cascade;
drop type if exists public.severity          cascade;
drop type if exists public.user_role         cascade;
