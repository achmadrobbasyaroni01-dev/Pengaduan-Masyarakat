-- =====================================================================
--  Skema awal: Website Profil Desa & Sistem Pengaduan Masyarakat
--  Jalankan di Supabase: SQL Editor > New query > tempel > Run.
-- =====================================================================

-- ---------- Tipe ----------
create type public.user_role as enum ('admin', 'petugas');

create type public.complaint_status as enum (
  'menunggu_verifikasi',
  'sedang_diverifikasi',
  'ditolak',
  'diterima',
  'menunggu_penugasan',
  'menunggu_musyawarah',
  'menunggu_anggaran',
  'sedang_dikerjakan',
  'menunggu_validasi',
  'perlu_perbaikan',
  'selesai'
);

create type public.severity as enum ('ringan', 'berat');

-- ---------- Tabel referensi ----------
create table public.divisions (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  created_at timestamptz not null default now()
);

create table public.categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

-- Hari libur untuk perhitungan hari kerja SLA (isi manual per tahun).
create table public.holidays (
  date date primary key,
  name text not null
);

-- ---------- Pengguna panel (admin & petugas) ----------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null,
  role        public.user_role not null,
  division_id uuid references public.divisions (id) on delete set null,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

-- ---------- Pembuat kode ----------
-- Kode tiket (RAHASIA, dipakai pelapor untuk melacak): TKT-XXXX-XXXX-XXXX, 48 bit acak.
create function public.generate_ticket_code()
returns text
language sql
volatile
as $$
  select 'TKT-' || upper(substr(h, 1, 4)) || '-' || upper(substr(h, 5, 4)) || '-' || upper(substr(h, 9, 4))
  from (select replace(gen_random_uuid()::text, '-', '') as h) s
$$;

-- Nomor publik (BOLEH tampil di daftar publik): LP-2026-00001. Tidak bisa dipakai untuk melacak.
create sequence public.complaint_ref_seq;

create function public.generate_public_ref()
returns text
language sql
volatile
as $$
  select 'LP-' || to_char(now() at time zone 'Asia/Jakarta', 'YYYY') || '-'
         || lpad(nextval('public.complaint_ref_seq')::text, 5, '0')
$$;

-- ---------- Pengaduan ----------
create table public.complaints (
  id                   uuid primary key default gen_random_uuid(),
  ticket_code          text not null unique default public.generate_ticket_code(),
  public_ref           text not null unique default public.generate_public_ref(),

  reporter_name        text not null,
  reporter_phone       text not null,
  reporter_address     text not null,

  category_id          uuid not null references public.categories (id),
  title                text not null,
  description          text not null,
  location_text        text not null,
  evidence_paths       text[] not null default '{}',

  status               public.complaint_status not null default 'menunggu_verifikasi',
  severity             public.severity,
  is_public            boolean not null default true,
  public_note          text,            -- alasan penolakan / ringkasan penyelesaian (aman untuk publik)

  assigned_division_id uuid references public.divisions (id),
  assigned_to          uuid references public.profiles (id),
  admin_instruction    text,

  due_date             date,            -- tenggat penyelesaian (hari kerja)
  sla_verification_due timestamptz,     -- tenggat verifikasi (2 hari kerja)
  sla_paused_at        timestamptz,
  sla_pause_reason     text,

  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index on public.complaints (status);
create index on public.complaints (assigned_to);
create index on public.complaints (created_at desc);
create index on public.complaints (reporter_phone, created_at);

-- ---------- Riwayat aktivitas ----------
create table public.complaint_events (
  id           uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.complaints (id) on delete cascade,
  actor_id     uuid references auth.users (id) on delete set null,
  actor_label  text not null default 'Sistem',
  action       text not null,
  from_status  public.complaint_status,
  to_status    public.complaint_status,
  note         text,
  is_public    boolean not null default false,
  created_at   timestamptz not null default now()
);

create index on public.complaint_events (complaint_id, created_at);

-- ---------- Trigger ----------
create function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end
$$;

create trigger complaints_set_updated_at
  before update on public.complaints
  for each row execute function public.set_updated_at();

-- Setiap perubahan status otomatis tercatat di riwayat.
create function public.log_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status is distinct from old.status then
    insert into public.complaint_events
      (complaint_id, actor_id, actor_label, action, from_status, to_status, is_public)
    values (
      new.id,
      auth.uid(),
      coalesce((select full_name from public.profiles where id = auth.uid()), 'Sistem'),
      'Status diubah',
      old.status,
      new.status,
      true
    );
  end if;
  return new;
end
$$;

create trigger complaints_log_status
  after update of status on public.complaints
  for each row execute function public.log_status_change();

-- ---------- Row Level Security ----------
create function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() and is_active
$$;

alter table public.divisions        enable row level security;
alter table public.categories       enable row level security;
alter table public.holidays         enable row level security;
alter table public.profiles         enable row level security;
alter table public.complaints       enable row level security;
alter table public.complaint_events enable row level security;

-- Tidak ada policy untuk role `anon`: pengunjung tidak bisa membaca/menulis tabel secara langsung.
-- Pengaduan warga dan halaman publik dilayani server Next.js (service role).

-- profiles
create policy "profil sendiri" on public.profiles
  for select to authenticated using (id = auth.uid());
create policy "admin kelola profil" on public.profiles
  for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- divisions, categories, holidays: staf boleh baca, admin boleh kelola
create policy "staf baca divisi" on public.divisions
  for select to authenticated using (public.current_user_role() is not null);
create policy "admin kelola divisi" on public.divisions
  for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

create policy "staf baca kategori" on public.categories
  for select to authenticated using (public.current_user_role() is not null);
create policy "admin kelola kategori" on public.categories
  for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

create policy "staf baca hari libur" on public.holidays
  for select to authenticated using (public.current_user_role() is not null);
create policy "admin kelola hari libur" on public.holidays
  for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- complaints
create policy "admin kelola pengaduan" on public.complaints
  for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- Petugas hanya melihat pengaduan yang ditugaskan kepadanya.
-- Catatan: pembatasan kolom (mis. menyembunyikan data pelapor) dibuat di fase berikutnya lewat view/RPC.
create policy "petugas lihat tugasnya" on public.complaints
  for select to authenticated
  using (public.current_user_role() = 'petugas' and assigned_to = auth.uid());

-- complaint_events
create policy "admin kelola riwayat" on public.complaint_events
  for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

create policy "petugas lihat riwayat tugasnya" on public.complaint_events
  for select to authenticated
  using (
    public.current_user_role() = 'petugas'
    and exists (
      select 1 from public.complaints c
      where c.id = complaint_id and c.assigned_to = auth.uid()
    )
  );

-- ---------- Storage: bukti foto (privat) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bukti-pengaduan', 'bukti-pengaduan', false, 3145728,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
-- Tanpa policy storage: hanya server (service role) yang bisa mengunggah dan membuat signed URL.
