import { siteConfig } from "@/config/site";
import ZoomableImage from "./ZoomableImage";

export default function MapSection() {
  const { mode, imageSrc, embedUrl } = siteConfig.map;

  return (
    <section id="peta" className="border-y border-line bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-10 md:py-14">
        <h2 className="text-2xl font-extrabold tracking-tight md:text-3xl">Peta wilayah desa</h2>
        <p className="mt-2 max-w-prose text-base text-ink/80">
          Letak dusun dan batas wilayah {siteConfig.name}. Gunakan peta ini untuk menunjukkan lokasi masalah
          saat melapor.
        </p>

        <div className="mt-5 overflow-hidden rounded-3xl border border-line shadow-sm">
          {mode === "embed" ? (
            embedUrl ? (
              <iframe
                title={`Peta wilayah ${siteConfig.name}`}
                src={embedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-72 w-full md:h-[26rem]"
              />
            ) : (
              <div className="grid h-72 place-items-center md:h-[26rem] bg-primary-tint px-6 text-center text-muted">
                Peta Google belum diatur. Isi NEXT_PUBLIC_MAP_EMBED_URL di .env.local, atau ubah map.mode
                menjadi "image" di src/config/site.ts.
              </div>
            )
          ) : (
            <ZoomableImage src={imageSrc} alt={`Peta wilayah ${siteConfig.name}`} />
          )}
        </div>
      </div>
    </section>
  );
}
