-- =====================================================================
--  SETUP LENGKAP, AMAN DIJALANKAN BERULANG KALI
--  Menggabungkan 0001_init.sql + 0002_admin_workflow.sql + seed.sql.
--
--  - Objek yang sudah ada dilewati, bukan menimbulkan error.
--  - TIDAK menghapus tabel maupun data apa pun. Perintah "drop policy" dan
--    "drop trigger" hanya membuang aturan lama lalu membuatnya lagi.
--  - Bila Supabase menampilkan peringatan "destructive operations",
--    pilih "Run this query": peringatan itu karena kata "drop" di atas.
--
--  Cara pakai: SQL Editor > New query > tempel seluruh isi file > Run.
-- =====================================================================

-- ---------- Tipe ----------
do $$ begin
  create type public.user_role as enum ('admin', 'petugas');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.complaint_status as enum (
    'menunggu_verifikasi', 'sedang_diverifikasi', 'ditolak', 'diterima',
    'menunggu_penugasan', 'menunggu_musyawarah', 'menunggu_anggaran',
    'sedang_dikerjakan', 'menunggu_validasi', 'perlu_perbaikan', 'selesai'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.severity as enum ('ringan', 'berat');
exception when duplicate_object then null; end $$;

-- ---------- Tabel referensi ----------
create table if not exists public.divisions (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.holidays (
  date date primary key,
  name text not null
);

create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null,
  role        public.user_role not null,
  division_id uuid references public.divisions (id) on delete set null,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

-- ---------- Pembuat kode ----------
create sequence if not exists public.complaint_ref_seq;

create or replace function public.generate_ticket_code()
returns text
language sql
volatile
as $$
  select 'TKT-' || upper(substr(h, 1, 4)) || '-' || upper(substr(h, 5, 4)) || '-' || upper(substr(h, 9, 4))
  from (select replace(gen_random_uuid()::text, '-', '') as h) s
$$;

create or replace function public.generate_public_ref()
returns text
language sql
volatile
as $$
  select 'LP-' || to_char(now() at time zone 'Asia/Jakarta', 'YYYY') || '-'
         || lpad(nextval('public.complaint_ref_seq')::text, 5, '0')
$$;

-- ---------- Pengaduan ----------
create table if not exists public.complaints (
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
  public_note          text,

  assigned_division_id uuid references public.divisions (id),
  assigned_to          uuid references public.profiles (id),
  admin_instruction    text,

  due_date             date,
  sla_verification_due timestamptz,
  sla_paused_at        timestamptz,
  sla_pause_reason     text,

  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

-- Kolom tambahan (dari 0002). Aman bila tabel lama belum punya kolom ini.
alter table public.complaints
  add column if not exists severity_reason text,
  add column if not exists assigned_at     timestamptz,
  add column if not exists started_at      timestamptz,
  add column if not exists resolved_at     timestamptz;

create index if not exists complaints_status_idx         on public.complaints (status);
create index if not exists complaints_assigned_to_idx    on public.complaints (assigned_to);
create index if not exists complaints_created_at_idx     on public.complaints (created_at desc);
create index if not exists complaints_phone_created_idx  on public.complaints (reporter_phone, created_at);

-- ---------- Riwayat aktivitas ----------
create table if not exists public.complaint_events (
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

create index if not exists complaint_events_complaint_idx on public.complaint_events (complaint_id, created_at);

-- ---------- Trigger ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end
$$;

drop trigger if exists complaints_set_updated_at on public.complaints;
create trigger complaints_set_updated_at
  before update on public.complaints
  for each row execute function public.set_updated_at();

create or replace function public.log_status_change()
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

drop trigger if exists complaints_log_status on public.complaints;
create trigger complaints_log_status
  after update of status on public.complaints
  for each row execute function public.log_status_change();

-- ---------- Row Level Security ----------
create or replace function public.current_user_role()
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

-- profiles
drop policy if exists "profil sendiri" on public.profiles;
create policy "profil sendiri" on public.profiles
  for select to authenticated using (id = auth.uid());

drop policy if exists "admin kelola profil" on public.profiles;
create policy "admin kelola profil" on public.profiles
  for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- divisions
drop policy if exists "staf baca divisi" on public.divisions;
create policy "staf baca divisi" on public.divisions
  for select to authenticated using (public.current_user_role() is not null);

drop policy if exists "admin kelola divisi" on public.divisions;
create policy "admin kelola divisi" on public.divisions
  for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- categories
drop policy if exists "staf baca kategori" on public.categories;
create policy "staf baca kategori" on public.categories
  for select to authenticated using (public.current_user_role() is not null);

drop policy if exists "admin kelola kategori" on public.categories;
create policy "admin kelola kategori" on public.categories
  for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- holidays
drop policy if exists "staf baca hari libur" on public.holidays;
create policy "staf baca hari libur" on public.holidays
  for select to authenticated using (public.current_user_role() is not null);

drop policy if exists "admin kelola hari libur" on public.holidays;
create policy "admin kelola hari libur" on public.holidays
  for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- complaints
drop policy if exists "admin kelola pengaduan" on public.complaints;
create policy "admin kelola pengaduan" on public.complaints
  for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- (policy petugas dihapus: petugas membaca lewat view petugas_tasks, lihat bagian Fase 2b)

-- complaint_events
drop policy if exists "admin kelola riwayat" on public.complaint_events;
create policy "admin kelola riwayat" on public.complaint_events
  for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');


-- ---------- Izin tabel ----------
-- service_role: server Next.js (pengaduan warga, halaman publik).
-- authenticated: admin/petugas yang login; tetap dibatasi aturan RLS di atas.
-- anon (pengunjung biasa) sengaja tidak diberi izin apa pun.
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables    in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to authenticated, service_role;

-- ---------- Fase 2b: alur petugas (dari 0003) ----------
-- Foto progres dan hasil pekerjaan dari petugas
alter table public.complaints
  add column if not exists result_paths text[] not null default '{}';

-- ---------- Fase 2d: progres terlihat pelapor, foto per aktivitas, urutan status ----------
-- Foto menempel pada aktivitas (bukan satu daftar per laporan).
-- owner_visible: terlihat oleh pemegang kode tiket (pelapor). is_public: terlihat semua orang.
alter table public.complaint_events
  add column if not exists photo_paths   text[]  not null default '{}',
  add column if not exists owner_visible boolean not null default false;

-- Foto hasil yang dipilih admin untuk tampil publik setelah laporan selesai.
alter table public.complaints
  add column if not exists public_photo_paths text[] not null default '{}';

-- Aktivitas lama dari petugas ikut terlihat pelapor (aman diulang).
update public.complaint_events
   set owner_visible = true
 where not owner_visible
   and action in ('Catatan progres', 'Hasil dikirim untuk validasi');

-- Urutan status menurut alur kerja (bukan urutan enum), untuk pengurutan daftar admin.
create or replace function public.status_rank(s public.complaint_status)
returns smallint
language sql
immutable
as $$
  select (case s
    when 'menunggu_verifikasi' then 1
    when 'sedang_diverifikasi' then 2
    when 'diterima'            then 3
    when 'menunggu_penugasan'  then 4
    when 'menunggu_musyawarah' then 5
    when 'menunggu_anggaran'   then 6
    when 'sedang_dikerjakan'   then 7
    when 'perlu_perbaikan'     then 8
    when 'menunggu_validasi'   then 9
    when 'selesai'             then 10
    when 'ditolak'             then 11
  end)::smallint
$$;

alter table public.complaints
  add column if not exists status_rank smallint generated always as (public.status_rank(status)) stored;

create index if not exists complaints_status_rank_idx on public.complaints (status_rank);

-- Petugas TIDAK lagi membaca tabel langsung. Mereka hanya membaca dua tampilan di bawah,
-- yang sudah membuang data pelapor (nama, telepon, alamat) dan catatan internal admin.
drop policy if exists "petugas lihat tugasnya" on public.complaints;
drop policy if exists "petugas lihat riwayat tugasnya" on public.complaint_events;

create or replace view public.petugas_tasks as
select
  c.id, c.public_ref, c.title, c.description, c.location_text,
  c.status, c.severity, c.due_date, c.admin_instruction,
  c.evidence_paths, c.result_paths,
  c.assigned_at, c.started_at, c.resolved_at, c.created_at, c.updated_at,
  cat.name as category_name,
  d.name   as division_name
from public.complaints c
join public.categories cat on cat.id = c.category_id
left join public.divisions d on d.id = c.assigned_division_id
where c.assigned_to = auth.uid();

create or replace view public.petugas_task_events as
select e.id, e.complaint_id, e.actor_label, e.action, e.note, e.is_public, e.created_at,
       e.photo_paths, e.owner_visible
from public.complaint_events e
join public.complaints c on c.id = e.complaint_id
where c.assigned_to = auth.uid()
  and (
    e.is_public
    or e.action in (
      'Catatan progres', 'Hasil dikirim untuk validasi',
      'Validasi: perlu perbaikan', 'Validasi: hasil disetujui', 'Tenggat diubah'
    )
    or e.action like 'Penugasan:%'
  );

revoke all on public.petugas_tasks, public.petugas_task_events from anon;
grant select on public.petugas_tasks, public.petugas_task_events to authenticated, service_role;

-- ---------- Fungsi aksi petugas ----------
-- Pemeriksa bersama: peran petugas, tugas miliknya, dan status yang diizinkan.
create or replace function public.petugas_guard(p_id uuid, p_allowed public.complaint_status[])
returns public.complaints
language plpgsql
security definer
set search_path = public
as $$
declare
  c public.complaints;
begin
  if public.current_user_role() is distinct from 'petugas' then
    raise exception 'Akses ditolak.';
  end if;
  select * into c from public.complaints where id = p_id and assigned_to = auth.uid();
  if not found then
    raise exception 'Tugas tidak ditemukan.';
  end if;
  if not (c.status = any (p_allowed)) then
    raise exception 'Status tugas sudah berubah. Muat ulang halaman, lalu coba lagi.';
  end if;
  return c;
end
$$;

-- Mulai mengerjakan, atau mulai memperbaiki setelah diminta admin
create or replace function public.petugas_start_task(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.petugas_guard(p_id, array['menunggu_penugasan', 'perlu_perbaikan']::public.complaint_status[]);
  update public.complaints
     set status = 'sedang_dikerjakan', started_at = coalesce(started_at, now())
   where id = p_id;
end
$$;

-- Catatan perkembangan (+ foto progres). Terlihat pelapor lewat kode tiket.
create or replace function public.petugas_add_progress(p_id uuid, p_note text, p_paths text[])
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
begin
  perform public.petugas_guard(p_id, array['sedang_dikerjakan']::public.complaint_status[]);
  if coalesce(length(trim(p_note)), 0) < 5 then
    raise exception 'Catatan progres minimal 5 karakter.';
  end if;
  select full_name into v_name from public.profiles where id = auth.uid();
  update public.complaints
     set result_paths = result_paths || coalesce(p_paths, '{}')
   where id = p_id;
  insert into public.complaint_events
    (complaint_id, actor_id, actor_label, action, note, is_public, owner_visible, photo_paths)
  values
    (p_id, auth.uid(), coalesce(v_name, 'Petugas'), 'Catatan progres', trim(p_note), false, true, coalesce(p_paths, '{}'));
end
$$;

-- Kirim hasil untuk divalidasi admin. Terlihat pelapor lewat kode tiket;
-- foto yang tampil publik dipilih admin saat menyetujui.
create or replace function public.petugas_submit(p_id uuid, p_summary text, p_paths text[])
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
begin
  perform public.petugas_guard(p_id, array['sedang_dikerjakan']::public.complaint_status[]);
  if coalesce(length(trim(p_summary)), 0) < 10 then
    raise exception 'Ringkasan hasil minimal 10 karakter.';
  end if;
  select full_name into v_name from public.profiles where id = auth.uid();
  update public.complaints
     set status = 'menunggu_validasi',
         result_paths = result_paths || coalesce(p_paths, '{}')
   where id = p_id;
  insert into public.complaint_events
    (complaint_id, actor_id, actor_label, action, note, is_public, owner_visible, photo_paths)
  values
    (p_id, auth.uid(), coalesce(v_name, 'Petugas'), 'Hasil dikirim untuk validasi', trim(p_summary), false, true, coalesce(p_paths, '{}'));
end
$$;

revoke all on function public.petugas_guard(uuid, public.complaint_status[]) from public, anon, authenticated;
revoke all on function public.petugas_start_task(uuid)                        from public, anon;
revoke all on function public.petugas_add_progress(uuid, text, text[])       from public, anon;
revoke all on function public.petugas_submit(uuid, text, text[])             from public, anon;
grant execute on function public.petugas_start_task(uuid)                    to authenticated;
grant execute on function public.petugas_add_progress(uuid, text, text[])    to authenticated;
grant execute on function public.petugas_submit(uuid, text, text[])          to authenticated;

-- ---------- Storage: bucket foto bukti (privat) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bukti-pengaduan', 'bukti-pengaduan', false, 3145728,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- ---------- Data awal (dilewati bila sudah ada) ----------
insert into public.categories (name) values
  ('Jalan dan infrastruktur'),
  ('Kebersihan dan lingkungan'),
  ('Air bersih dan irigasi'),
  ('Penerangan jalan'),
  ('Keamanan dan ketertiban'),
  ('Pelayanan administrasi'),
  ('Kesehatan'),
  ('Lainnya')
on conflict (name) do nothing;

insert into public.divisions (name) values
  ('Sarana dan Prasarana'),
  ('Kesejahteraan Masyarakat'),
  ('Pemerintahan'),
  ('Keuangan dan Perencanaan')
on conflict (name) do nothing;
