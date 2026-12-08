-- =====================================================================
--  Fase 2b: alur petugas + pembatasan data untuk petugas
--  Jalankan setelah 0001 dan 0002 (atau setup-lengkap.sql).
--  Aman dijalankan berulang. Tidak menghapus data.
-- =====================================================================

-- Foto progres dan hasil pekerjaan dari petugas
alter table public.complaints
  add column if not exists result_paths text[] not null default '{}';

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
select e.id, e.complaint_id, e.actor_label, e.action, e.note, e.is_public, e.created_at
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

-- Catatan perkembangan (+ foto progres)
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
  insert into public.complaint_events (complaint_id, actor_id, actor_label, action, note, is_public)
  values (p_id, auth.uid(), coalesce(v_name, 'Petugas'), 'Catatan progres', trim(p_note), false);
end
$$;

-- Kirim hasil untuk divalidasi admin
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
  insert into public.complaint_events (complaint_id, actor_id, actor_label, action, note, is_public)
  values (p_id, auth.uid(), coalesce(v_name, 'Petugas'), 'Hasil dikirim untuk validasi', trim(p_summary), false);
end
$$;

revoke all on function public.petugas_guard(uuid, public.complaint_status[]) from public, anon, authenticated;
revoke all on function public.petugas_start_task(uuid)                        from public, anon;
revoke all on function public.petugas_add_progress(uuid, text, text[])       from public, anon;
revoke all on function public.petugas_submit(uuid, text, text[])             from public, anon;
grant execute on function public.petugas_start_task(uuid)                    to authenticated;
grant execute on function public.petugas_add_progress(uuid, text, text[])    to authenticated;
grant execute on function public.petugas_submit(uuid, text, text[])          to authenticated;
