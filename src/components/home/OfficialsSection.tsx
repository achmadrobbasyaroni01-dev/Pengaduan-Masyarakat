import { siteConfig } from "@/config/site";
import OfficialsCarousel from "./OfficialsCarousel";

export default function OfficialsSection() {
  return (
    <section id="pemerintahan" className="mx-auto max-w-6xl px-4 py-10 md:py-14">
      <h2 className="text-2xl font-extrabold tracking-tight md:text-3xl">Pemerintahan desa</h2>
      <p className="mt-2 max-w-prose text-base text-ink/80">
        Perangkat yang melayani warga {siteConfig.name}. Geser untuk melihat yang lainnya.
      </p>
      <div className="mt-5">
        <OfficialsCarousel officials={siteConfig.officials} />
      </div>
    </section>
  );
}
