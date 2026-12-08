-- =====================================================================
--  0004: progres terlihat pelapor, foto per aktivitas, urutan status
--  Aman dijalankan berulang. Jalankan SETELAH setup-lengkap.sql / migrasi 0003.
--  (Bila kamu menjalankan setup-lengkap.sql versi terbaru, file ini sudah termasuk
--   di dalamnya dan tidak perlu dijalankan lagi.)
-- =====================================================================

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

-- Tampilan petugas: tambah foto dan penanda terlihat pelapor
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

grant execute on function public.petugas_add_progress(uuid, text, text[]) to authenticated;
grant execute on function public.petugas_submit(uuid, text, text[])       to authenticated;
