-- Data awal. Jalankan sekali setelah 0001_init.sql. Ubah sesuai kebutuhan desa.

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
