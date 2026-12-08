/**
 * ======================================================================
 *  PUSAT PENGATURAN KONTEN SITUS PUBLIK
 *  Semua teks, angka, foto, dan tombol-pengalih beranda ada di file ini.
 *  Teks di bawah ini hanya CONTOH: ganti dengan data desa yang sebenarnya.
 * ======================================================================
 */
export const siteConfig = {
  // Nama, alamat, telepon, dan email diisi lewat .env.local
  name: process.env.NEXT_PUBLIC_VILLAGE_NAME || "Desa Anda",
  address: process.env.NEXT_PUBLIC_VILLAGE_ADDRESS || "Alamat kantor desa belum diisi",
  phone: process.env.NEXT_PUBLIC_VILLAGE_PHONE || "",
  email: process.env.NEXT_PUBLIC_VILLAGE_EMAIL || "",
  officeHours: "Senin sampai Jumat, 08.00 sampai 15.00 WIB",

  // ---------------------------------------------------------------- HERO
  hero: {
    /**
     * Posisi teks hero:
     *   "split"  = teks di kiri, kartu "Lacak laporan" di kanan
     *   "center" = semua di tengah
     */
    layout: "split" as "split" | "center",

    /**
     * Gambar latar hero. Simpan file di folder  public/images/  lalu tulis jalurnya,
     * contoh: "/images/hero.jpg". Kosongkan ("") untuk memakai latar gradasi warna tema.
     * Saran: foto landscape, lebar minimal 1600px, ukuran di bawah 400 KB.
     */
    image: "",
  },

  // ---------------------------------------------------------------- PROFIL
  profile: [
    "Tulis profil singkat desa di sini: letak wilayah, potensi desa, dan sejarah singkatnya.",
    "Teks ini ada di src/config/site.ts. Ganti sesuai data desa yang sebenarnya.",
  ],
  vision: "Mewujudkan desa yang mandiri, sejahtera, dan terbuka dalam melayani seluruh warga.",
  missions: [
    "Meningkatkan kualitas layanan publik yang cepat, jelas, dan transparan.",
    "Memperbaiki sarana dan prasarana desa secara bertahap dan merata.",
    "Mendorong ekonomi warga lewat potensi pertanian, UMKM, dan BUMDes.",
    "Menguatkan gotong royong dan partisipasi warga dalam pembangunan.",
  ],

  // icon: "dusun" | "rt" | "warga"
  population: [
    { label: "Dusun", value: 4, icon: "dusun" as const },
    { label: "RT", value: 22, icon: "rt" as const },
    { label: "Warga", value: 5800, icon: "warga" as const },
  ],

  // ---------------------------------------------------------------- PETA
  map: {
    /**
     * Pilih salah satu:
     *   "image" = gambar peta yang bisa di-zoom dan digeser (pakai imageSrc)
     *   "embed" = Google Maps asli (pakai NEXT_PUBLIC_MAP_EMBED_URL di .env.local)
     */
    mode: "image" as "image" | "embed",
    /** Gambar peta. Ganti file public/images/peta-desa.svg atau arahkan ke file lain, contoh "/images/peta-desa.jpg". */
    imageSrc: "/images/peta-desa.svg",
    embedUrl: process.env.NEXT_PUBLIC_MAP_EMBED_URL || "",
  },

  // ---------------------------------------------------------------- PEMERINTAHAN
  // photo: jalur foto di folder public, contoh "/images/perangkat/kades.jpg".
  // Kosongkan ("") untuk memakai inisial nama. Foto potret rasio 4:5 paling pas.
  officials: [
    { role: "Kepala Desa", name: "Nama Kepala Desa", photo: "" },
    { role: "Sekretaris Desa", name: "Nama Sekretaris Desa", photo: "" },
    { role: "Kaur Keuangan", name: "Nama Kaur Keuangan", photo: "" },
    { role: "Kaur Perencanaan", name: "Nama Kaur Perencanaan", photo: "" },
    { role: "Kasi Pemerintahan", name: "Nama Kasi Pemerintahan", photo: "" },
    { role: "Kasi Kesejahteraan", name: "Nama Kasi Kesejahteraan", photo: "" },
    { role: "Kasi Pelayanan", name: "Nama Kasi Pelayanan", photo: "" },
  ],

  // ---------------------------------------------------------------- FOOTER
  // Kosongkan ("") untuk menyembunyikan ikon. WhatsApp: "https://wa.me/6281234567890"
  social: {
    facebook: "https://facebook.com/",
    instagram: "https://instagram.com/",
    youtube: "https://youtube.com/",
    whatsapp: "",
  },
};
