# Pengaduan Masyarakat

Website profil desa sekaligus sistem pengaduan masyarakat, dibangun dengan Next.js (App Router), Tailwind CSS v4, dan Supabase.

## Teknologi

- Next.js 15 (App Router) + React 19 + TypeScript
- Tailwind CSS v4
- Supabase (Auth, PostgreSQL, Row Level Security, Storage)
- `zod` untuk validasi dan `lucide-react` untuk ikon

## Riwayat pengembangan

**Fase 1:** fondasi, halaman publik, pengaduan warga, login panel, dashboard.
**Fase 2a:** halaman detail pengaduan dan seluruh aksi admin.
**Fase 2b:** alur petugas lengkap, pengelolaan, laporan, profil akun, dan tampilan panel yang diperbarui.
**Fase 2c:** redesain tampilan panel admin dan petugas (HP lebih dulu): penunjuk tahapan, tab, satu kartu "Langkah berikutnya", menu bawah di HP, daftar berbentuk kartu di HP, dan tombol Detail di daftar laporan publik. Tidak ada perubahan database.
**Fase 2d:** progres pengerjaan untuk pelapor. Foto menempel pada aktivitas; pemegang kode tiket (`/lacak`) melihat catatan dan foto progres lengkap lewat linimasa yang bisa dibuka; halaman publik (`/laporan/[ref]`) hanya menampilkan detail, riwayat status, dan foto hasil yang dipilih admin setelah laporan selesai. Daftar pengaduan admin bisa diurutkan per kolom, dan filter status berupa dropdown (admin dan petugas). **Perlu SQL baru:** `supabase/migrations/0004_progres_publik.sql` (atau jalankan ulang `setup-lengkap.sql` terbaru; keduanya aman diulang).
**Fase 2e (versi ini):** menu Pengelolaan admin (akun petugas, divisi, kategori, hari libur) berbentuk tabel dengan pencarian, filter, pengurutan kolom, dan tambah atau ubah lewat pop-up. Tidak ada perubahan database dan tidak perlu SQL baru.

## Yang sudah ada

Publik (tanpa login):
- Beranda: hero, kotak lacak tiket, statistik, alur pengaduan, profil, pemerintahan desa, peta, kontak
- Ajukan pengaduan: validasi, foto bukti (maks 3), honeypot, batas 5 laporan per nomor per jam,
  tenggat verifikasi 2 hari kerja (melewati akhir pekan dan tabel `holidays`)
- Laporan publik: daftar + cari + filter + halaman, detail dengan riwayat aman publik
- Lacak laporan dengan kode tiket rahasia

Panel (`/panel/login`):
- Login email + kata sandi (Supabase Auth), pengalihan otomatis sesuai peran
- Admin: dashboard (ringkasan, melewati tenggat, terbaru) dan daftar pengaduan per tab
- **Admin, detail pengaduan** (tombol Detail di daftar): isi laporan, data pelapor, foto bukti (tautan 10 menit),
  riwayat lengkap, dan aksi sesuai status:
  - Mulai verifikasi, terima, atau tolak (alasan wajib, tampil di publik)
  - Tentukan tingkat keparahan (ringan atau berat; berat wajib beralasan)
  - Tugaskan ke divisi dan petugas dengan tenggat dan instruksi (ringan maksimal 14 hari kerja)
  - Tahan untuk musyawarah atau anggaran (SLA dijeda), lalu lanjutkan (tenggat bergeser otomatis)
  - Ubah tenggat (alasan wajib, nilai sebelum dan sesudah tercatat)
  - Validasi: setujui dan selesaikan (dengan ringkasan publik) atau minta perbaikan
  - Catatan internal, serta sembunyikan atau tampilkan di daftar publik
  - Aksi kritis (tolak, selesaikan, ubah tenggat, tahan, ganti penugasan) meminta konfirmasi;
    isian tidak hilang bila aksi gagal
- **Petugas:** dashboard (ringkasan, pengingat tenggat), Tugas saya (tab: semua, baru, sedang dikerjakan,
  perlu perbaikan, menunggu validasi) dengan tombol Detail, dan Riwayat (filter tanggal selesai).
  Di detail tugas: mulai mengerjakan, catatan progres + foto, kirim hasil untuk validasi, dan mulai perbaikan
  bila admin meminta. Petugas **tidak** melihat nama, telepon, atau alamat pelapor, maupun catatan internal admin.
- **Admin, Pengelolaan:** akun petugas (buat, ubah nama/divisi, ganti kata sandi, aktif/nonaktif dengan konfirmasi;
  tidak bisa dinonaktifkan bila masih memegang tugas aktif), divisi, kategori (disembunyikan, tidak dihapus), dan
  kalender hari libur.
- **Admin, Laporan:** statistik per rentang tanggal (status, kategori, kinerja divisi dan petugas, rata-rata waktu
  selesai, keterlambatan), unduh CSV (tanpa data pelapor dan kode tiket), dan cetak.
- **Admin, Dashboard:** grafik pengaduan 6 bulan terakhir dan aktivitas terbaru. Daftar pengaduan punya pencarian.
- **Profil akun** (admin dan petugas): ubah nama dan ganti kata sandi (kata sandi lama diverifikasi).

Database: tabel, enum status, trigger riwayat otomatis, Row Level Security, bucket foto privat.

## Belum ada (fase berikutnya)

1. Notifikasi internal (lonceng), email atau WhatsApp ke pelapor
2. Pengaturan konten beranda, data wilayah, dan aturan SLA dari panel (saat ini di `src/config/site.ts` dan konstanta kode)
3. Kompres foto di sisi klien, hapus data lokasi (EXIF), dan tampilan foto di halaman publik
4. Rate limit untuk pelacakan tiket, matikan pendaftaran publik di Supabase Auth, pengujian otomatis, dan deploy
5. Grafik yang lebih kaya dan ekspor PDF

Hari libur kini diatur dari **Pengelolaan > Kalender hari libur** (SLA hanya melewati Sabtu dan Minggu bila
kosong). Alternatifnya lewat SQL Editor:

```sql
insert into public.holidays (date, name) values
  ('2027-01-01', 'Tahun Baru Masehi'),
  ('2027-08-17', 'Hari Kemerdekaan');
```

## Catatan tafsir alur

Dokumen alur menyebut dua hal yang bisa dibaca berbeda: status "Menunggu Penugasan" berlanjut ke
"Sedang Dikerjakan", sementara petugas yang "mengubah status menjadi Sedang Dikerjakan". Versi ini memakai
tafsiran berikut: setelah admin menugaskan, status **tetap Menunggu Penugasan** (petugas dan tenggat sudah
terisi, ini yang nanti jadi "Tugas Baru" di dashboard petugas), dan status baru menjadi **Sedang Dikerjakan**
saat petugas menekan mulai. Tenggat 14 hari kerja dihitung sejak penugasan dan sudah memicu badge
"Terlambat" sejak tugas ditetapkan.

## Menjalankan

Prasyarat: Node.js 20 atau lebih baru, dan akun Supabase.

1. **Buat proyek Supabase** di supabase.com.
2. **Siapkan database.** Di dashboard buka *SQL Editor*, tempel seluruh isi
   `supabase/setup-lengkap.sql`, lalu Run. (Bila database sudah dibuat dari versi sebelumnya, cukup jalankan
   `supabase/migrations/0004_progres_publik.sql`.) File ini sudah menggabungkan migrasi 0001 sampai 0004 dan data awal,
   serta **aman dijalankan berulang** (objek yang sudah ada dilewati, tidak ada data yang dihapus).
   Bila muncul peringatan "destructive operations", pilih Run: itu hanya karena kata `drop policy`.
3. **Isi `.env.local`** (contohnya ada di `.env.example`). Salin URL proyek, *publishable key*, dan
   *secret key* dari *Project Settings > API Keys*. Nama lama (`NEXT_PUBLIC_SUPABASE_ANON_KEY`) juga masih
   didukung. Isi juga nama, alamat, telepon, dan email desa. **Hentikan lalu jalankan ulang `npm run dev`
   setiap kali `.env.local` diubah.**
   File ini berawalan titik, jadi mungkin tersembunyi di file manager.
4. **Pasang dan jalankan:**
   ```bash
   npm install
   npm run dev
   ```
   Buka http://localhost:3000.
5. **Buat admin pertama.**
   - Dashboard Supabase > *Authentication > Users > Add user* (centang *Auto Confirm User*).
   - Salin UUID user itu, lalu jalankan di SQL Editor:
     ```sql
     insert into public.profiles (id, full_name, role)
     values ('UUID-USER-DI-SINI', 'Nama Admin', 'admin');
     ```
   - Masuk di http://localhost:3000/panel/login
6. **Petugas** dibuat dengan cara sama, dengan `'petugas'` sebagai role (dan `division_id` bila perlu).
   Isi `division_id` petugas dengan salah satu id di tabel `divisions` supaya muncul saat penugasan.
   Sekarang cukup masuk sebagai admin dan tugaskan lewat halaman detail pengaduan.

## Mengatur beranda dan footer

Semua teks, angka, foto, dan pengalih ada di **`src/config/site.ts`** (teks di sana masih contoh).

| Yang ingin diatur | Letaknya |
|---|---|
| Posisi hero: tengah atau kiri-kanan | `hero.layout`: `"center"` atau `"split"` |
| Gambar latar hero | taruh file di `public/images/`, lalu isi `hero.image`, contoh `"/images/hero.jpg"` (kosong = gradasi warna tema) |
| Visi, misi, profil | `vision`, `missions`, `profile` |
| Dusun, RT, warga | `population` |
| Peta: gambar zoom atau Google Maps | `map.mode`: `"image"` atau `"embed"` |
| Gambar peta | `map.imageSrc` (ganti `public/images/peta-desa.svg`, boleh `.jpg` atau `.png`) |
| Alamat Google Maps | `NEXT_PUBLIC_MAP_EMBED_URL` di `.env.local` (isi `src` dari *Share > Embed a map*) |
| Foto, nama, jabatan perangkat | `officials` (foto di `public/images/perangkat/`, kosong = inisial nama) |
| Ikon sosmed footer | `social` (kosongkan untuk menyembunyikan) |
| Telepon dan email footer | `NEXT_PUBLIC_VILLAGE_PHONE`, `NEXT_PUBLIC_VILLAGE_EMAIL` di `.env.local` |
| Urutan bagian beranda | `src/app/(public)/page.tsx`: pindahkan barisnya |

## Jika halaman publik menampilkan error database

Saat `npm run dev`, buka **http://localhost:3000/api/health**. Halaman ini mencoba terhubung ke Supabase
dan menuliskan penyebabnya (env belum terbaca, jaringan, kunci ditolak, izin tabel, atau tabel belum ada)
beserta langkah perbaikannya. Isi kunci tidak pernah ditampilkan, dan halaman ini mati otomatis di production.

## Mengganti warna, font, atau sudut

Cukup edit **satu file: `src/styles/theme.css`**. Semua komponen memakai nama token
(`bg-primary`, `text-ink`, `border-line`, dst.), tidak ada kode warna lain di kode program.
Contoh: ubah `--color-primary` dan seluruh tombol, link, serta ikon merek ikut berubah.

Yang tidak ada di file itu: dua font (Inter dan Plus Jakarta Sans) dipilih di `src/app/layout.tsx`,
dan ilustrasi hero (`src/components/public/HeroScene.tsx`) memakai token warna yang sama.

## Struktur folder

```
src/
  app/
    (public)/        beranda, pengaduan, laporan, lacak
    api/health/      diagnosis koneksi Supabase (hanya development)
    panel/           login, admin (dashboard, pengaduan, pengelolaan, laporan, akun), petugas (dashboard, tugas, riwayat, akun)
  components/        home (bagian beranda), ui, public, panel
  config/site.ts     identitas dan konten sementara desa
  lib/
    supabase/        klien server, service role (khusus server), middleware sesi
    data/            query publik (service role) dan panel (sesi pengguna + RLS)
    status.ts        daftar status, label, warna, aturan "Terlambat"
    sla.ts           hitung hari kerja (WIB)
  styles/theme.css   token tampilan
public/images/       gambar hero, peta, dan foto perangkat desa
supabase/
  setup-lengkap.sql   jalankan ini (gabungan, aman diulang)
  migrations/0001-0004  versi terpisah (0003 = alur petugas, 0004 = progres publik)
  reset-database.sql  HAPUS semua objek project (data hilang)
  seed.sql
```

## Catatan keamanan

- `SUPABASE_SERVICE_ROLE_KEY` hanya dipakai di server dan melewati RLS. Jangan diberi awalan
  `NEXT_PUBLIC_`, dan jangan di-commit. `.env.local` sudah ada di `.gitignore`.
- Pengunjung (role `anon`) tidak punya akses langsung ke tabel. Pengaduan dan halaman publik dilayani
  server Next.js.
- **Dua identitas laporan:** `public_ref` (LP-2026-00001) tampil di daftar publik dan tidak bisa dipakai
  melacak. `ticket_code` (TKT-XXXX-XXXX-XXXX, 48 bit acak) rahasia dan hanya dimiliki pelapor.
- Pelacakan lewat URL belum dibatasi lajunya. Sebelum rilis, pasang rate limit (mis. di CDN/WAF).
- Foto bukti disimpan di bucket privat. Hapus data lokasi (EXIF) dari foto sebelum ditampilkan ke publik
  bila nanti fitur tampilan foto ditambahkan.
#   P e n g a d u a n - M a s y a r a k a t  
 