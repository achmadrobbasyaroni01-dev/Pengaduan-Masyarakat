-- Fase 2: kolom tambahan untuk alur verifikasi, penugasan, dan penutupan.
-- Jalankan setelah 0001_init.sql.

alter table public.complaints
  add column if not exists severity_reason text,        -- alasan tingkat "berat" / tenggat khusus
  add column if not exists assigned_at     timestamptz, -- saat penugasan (dasar SLA 14 hari kerja)
  add column if not exists started_at      timestamptz, -- saat petugas mulai mengerjakan (Fase 2b)
  add column if not exists resolved_at     timestamptz; -- saat admin menyetujui hasil
