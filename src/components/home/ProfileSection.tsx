import { Building2, Eye, Flag, MapPinned, Users } from "lucide-react";
import { siteConfig } from "@/config/site";

const POP_ICONS = { dusun: MapPinned, rt: Building2, warga: Users };

export default function ProfileSection() {
  return (
    <section id="profil" className="mx-auto max-w-6xl px-4 py-10 md:py-14">
      <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr] lg:gap-10">
        {/* Kiri: profil, visi, misi */}
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight md:text-3xl">Profil {siteConfig.name}</h2>
          <div className="mt-3 max-w-prose space-y-2 text-base text-ink/80">
            {siteConfig.profile.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="relative overflow-hidden rounded-2xl rounded-tr-[2.5rem] bg-primary p-5 text-on-dark">
              <div className="pointer-events-none absolute -bottom-8 -right-8 size-28 rounded-full bg-on-dark/10" aria-hidden="true" />
              <span className="grid size-9 place-items-center rounded-xl bg-on-dark/15">
                <Eye className="size-4" aria-hidden="true" />
              </span>
              <h3 className="mt-3 text-lg font-bold">Visi</h3>
              <p className="relative mt-1.5 text-base leading-relaxed text-on-dark/90">{siteConfig.vision}</p>
            </div>

            <div className="rounded-2xl rounded-bl-[2.5rem] border border-line bg-surface p-5 shadow-sm">
              <span className="grid size-9 place-items-center rounded-xl bg-primary-tint text-primary-hover">
                <Flag className="size-4" aria-hidden="true" />
              </span>
              <h3 className="mt-3 text-lg font-bold">Misi</h3>
              <ol className="mt-2.5 space-y-2">
                {siteConfig.missions.map((m, i) => (
                  <li key={m} className="flex gap-2.5">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-primary-tint text-[11px] font-bold text-primary-hover">
                      {i + 1}
                    </span>
                    <span className="text-sm text-ink/80">{m}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>

        {/* Kanan: administrasi penduduk */}
        <aside className="h-fit rounded-2xl bg-primary-tint p-5">
          <h3 className="text-lg font-bold">Administrasi penduduk</h3>
          <p className="mt-0.5 text-sm text-ink/70">Gambaran wilayah dan jumlah warga.</p>
          <dl className="mt-4 space-y-2.5">
            {siteConfig.population.map((p) => {
              const Icon = POP_ICONS[p.icon];
              return (
                <div key={p.label} className="flex flex-col-reverse rounded-xl bg-surface p-3 shadow-sm">
                  <dt className="pl-[3.25rem] text-sm text-muted">{p.label}</dt>
                  <dd className="flex items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary-tint text-primary-hover">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="font-heading text-3xl font-extrabold leading-none">
                      {p.value.toLocaleString("id-ID")}
                    </span>
                  </dd>
                </div>
              );
            })}
          </dl>
        </aside>
      </div>
    </section>
  );
}
