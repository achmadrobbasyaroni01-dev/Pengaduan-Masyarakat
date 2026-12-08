import { Camera, Clock, UserX } from "lucide-react";
import { getCategories } from "@/lib/data/public";
import ComplaintForm from "./ComplaintForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ajukan Pengaduan" };

const chips = [
  { Icon: UserX, text: "Tanpa membuat akun" },
  { Icon: Clock, text: "Diverifikasi maksimal 2 hari kerja" },
  { Icon: Camera, text: "Foto membantu petugas menemukan lokasi" },
];

export default async function PengaduanPage() {
  const categories = await getCategories();

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:py-10">
      <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">Ajukan pengaduan</h1>
      <p className="mt-1.5 max-w-2xl text-ink/80">
        Ceritakan masalahnya sejelas mungkin. Setelah terkirim, kamu mendapat kode tiket untuk memantau prosesnya.
      </p>
      <ul className="mt-3 flex flex-wrap gap-2 text-sm">
        {chips.map(({ Icon, text }) => (
          <li key={text} className="inline-flex items-center gap-1.5 rounded-full bg-primary-tint px-3 py-1">
            <Icon className="size-3.5 text-primary-hover" aria-hidden="true" />
            {text}
          </li>
        ))}
      </ul>

      <div className="mt-5">
        {categories.length === 0 ? (
          <p className="rounded-card border border-dashed border-line p-6 text-muted">
            Formulir belum bisa dipakai karena daftar kategori kosong. Pastikan database Supabase sudah
            disiapkan (lihat README).
          </p>
        ) : (
          <ComplaintForm categories={categories} />
        )}
      </div>
    </div>
  );
}
