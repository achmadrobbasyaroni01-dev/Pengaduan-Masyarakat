import Link from "next/link";
import { ArrowRight, BadgeCheck, FilePenLine, ScanSearch, Ticket, Wrench } from "lucide-react";

const steps = [
  { Icon: FilePenLine, title: "Kirim laporan", text: "Isi formulir dan lampirkan foto bila ada. Tanpa akun." },
  { Icon: Ticket, title: "Simpan kode tiket", text: "Kode muncul setelah laporan terkirim, dipakai untuk melacak." },
  { Icon: ScanSearch, title: "Verifikasi", text: "Admin desa memeriksa laporanmu paling lama 2 hari kerja." },
  { Icon: Wrench, title: "Penanganan", text: "Petugas mengerjakan. Masalah ringan ditargetkan selesai 14 hari kerja sejak penugasan." },
  { Icon: BadgeCheck, title: "Selesai", text: "Admin memeriksa hasilnya. Ringkasan tampil di halaman pelacakan." },
];

export default function FlowSection() {
  return (
    <section id="alur" className="border-t border-line bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-10 md:py-14">
        <h2 className="text-2xl font-extrabold tracking-tight md:text-3xl">Bagaimana laporanmu diproses</h2>
        <p className="mt-2 max-w-prose text-base text-ink/80">Lima langkah dari laporan masuk sampai masalah selesai.</p>

        <ol className="mt-8 grid gap-5 md:grid-cols-5 md:gap-6">
          {steps.map(({ Icon, title, text }, i) => (
            <li
              key={title}
              className="relative flex gap-3.5 md:flex-col md:items-center md:text-center md:before:absolute md:before:left-[calc(50%+1.875rem)] md:before:top-[1.375rem] md:before:w-[calc(100%-2.25rem)] md:before:border-t-2 md:before:border-dashed md:before:border-line md:last:before:hidden"
            >
              <span className="relative grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-on-primary shadow-md shadow-primary/30">
                <Icon className="size-5" aria-hidden="true" />
                <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-surface text-[11px] font-bold text-primary-hover ring-2 ring-primary-tint">
                  {i + 1}
                </span>
              </span>
              <div>
                <h3 className="text-sm font-bold md:text-base">{title}</h3>
                <p className="mt-0.5 text-sm text-ink/75">{text}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl bg-primary-tint p-5 md:flex-row md:items-center md:px-6">
          <div>
            <h3 className="text-lg font-extrabold">Ada masalah di sekitarmu?</h3>
            <p className="text-sm text-ink/75">Laporkan sekarang, kami bantu kawal sampai selesai.</p>
          </div>
          <Link
            href="/pengaduan"
            className="inline-flex shrink-0 items-center gap-2 rounded-field bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary-hover"
          >
            Ajukan pengaduan
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
