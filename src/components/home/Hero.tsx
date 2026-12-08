import Link from "next/link";
import { ArrowRight } from "lucide-react";
import TrackForm from "@/components/public/TrackForm";
import { siteConfig } from "@/config/site";

export default function Hero() {
  const { layout, image } = siteConfig.hero;
  const split = layout === "split";

  return (
    <section className="relative isolate overflow-hidden bg-primary text-on-dark">
      {/* Latar: gambar (bila ada) + lapisan gradasi agar teks tetap terbaca */}
      {image ? (
        <>
          <img src={image} alt="" aria-hidden="true" className="absolute inset-0 -z-20 size-full object-cover" />
          <div className="absolute inset-0 -z-10 bg-linear-to-br from-ink/85 via-primary-hover/75 to-primary/60" />
        </>
      ) : (
        <div className="absolute inset-0 -z-10 bg-linear-to-br from-primary via-primary-hover to-ink" />
      )}
      <div
        className="pointer-events-none absolute -right-24 -top-24 -z-10 size-72 rounded-full bg-on-dark/10 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-32 -left-20 -z-10 size-72 rounded-full bg-primary-tint/15 blur-3xl"
        aria-hidden="true"
      />

      <div
        className={`mx-auto max-w-6xl px-4 pb-24 pt-10 md:pb-28 md:pt-14 ${
          split ? "grid items-center gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:gap-10" : "text-center"
        }`}
      >
        <div className={split ? "" : "mx-auto max-w-3xl"}>
          <h1 className="text-balance text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-[2.6rem]">
            Ada yang perlu diperbaiki di {siteConfig.name}? Laporkan, lalu pantau sampai selesai.
          </h1>
          <p className={`mt-3 max-w-xl text-base text-on-dark/85 md:text-lg ${split ? "" : "mx-auto"}`}>
            Tidak perlu akun. Setelah laporan terkirim, kamu mendapat kode tiket untuk melihat perkembangannya
            kapan saja.
          </p>

          <div className={`mt-6 flex flex-wrap gap-3 ${split ? "" : "justify-center"}`}>
            <Link
              href="/pengaduan"
              className="inline-flex items-center gap-2 rounded-field bg-surface px-5 py-3 text-sm font-semibold text-primary-hover shadow-lg shadow-ink/20 hover:bg-primary-tint"
            >
              Ajukan pengaduan
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/laporan"
              className="inline-flex items-center rounded-field border border-on-dark/40 px-5 py-3 text-sm font-semibold hover:bg-on-dark/10"
            >
              Lihat laporan publik
            </Link>
          </div>

          {!split && (
            <div className="mx-auto mt-7 max-w-md text-left">
              <p className="mb-2 text-center text-sm font-medium text-on-dark/85">Sudah punya kode tiket?</p>
              <TrackForm tone="onDark" />
            </div>
          )}
        </div>

        {split && (
          <div className="rounded-3xl bg-surface p-5 text-ink shadow-2xl shadow-ink/30 ring-1 ring-ink/10 md:p-6">
            <h2 className="text-lg font-bold">Lacak laporanmu</h2>
            <p className="mt-1 mb-4 text-sm text-muted">
              Masukkan kode tiket yang kamu terima setelah mengirim pengaduan.
            </p>
            <TrackForm />
          </div>
        )}
      </div>

      <svg
        className="absolute inset-x-0 bottom-0 h-8 w-full fill-canvas md:h-12"
        viewBox="0 0 1440 64"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M0 36 C240 84 480 4 720 28 C960 52 1200 76 1440 28 V64 H0 Z" />
      </svg>
    </section>
  );
}
