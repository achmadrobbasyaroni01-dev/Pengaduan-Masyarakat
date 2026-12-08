import Link from "next/link";
import { Clock, Facebook, Instagram, Landmark, Mail, MapPin, MessageCircle, Phone, Youtube } from "lucide-react";
import { siteConfig } from "@/config/site";

const menu = [
  { href: "/", label: "Beranda" },
  { href: "/laporan", label: "Laporan publik" },
  { href: "/pengaduan", label: "Ajukan pengaduan" },
  { href: "/lacak", label: "Lacak laporan" },
];

const info = [
  { href: "/#profil", label: "Profil desa" },
  { href: "/#peta", label: "Peta wilayah" },
  { href: "/#pemerintahan", label: "Pemerintahan desa" },
  { href: "/#alur", label: "Alur pengaduan" },
];

const SOCIALS = [
  { key: "facebook", label: "Facebook", Icon: Facebook },
  { key: "instagram", label: "Instagram", Icon: Instagram },
  { key: "youtube", label: "YouTube", Icon: Youtube },
  { key: "whatsapp", label: "WhatsApp", Icon: MessageCircle },
] as const;

const linkClass = "text-on-dark/75 transition hover:text-on-dark";

export default function Footer() {
  const socials = SOCIALS.filter((s) => siteConfig.social[s.key]);

  return (
    <footer className="bg-ink text-on-dark">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-9 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
        <div>
          <Link href="/" className="inline-flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-field bg-primary text-on-primary">
              <Landmark className="size-5" aria-hidden="true" />
            </span>
            <span className="font-heading text-base font-bold">{siteConfig.name}</span>
          </Link>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-on-dark/75">
            Situs resmi pemerintah desa. Sampaikan pengaduan, pantau penyelesaiannya, dan kenali perangkat
            desa yang melayani kamu.
          </p>
          {socials.length > 0 && (
            <ul className="mt-4 flex gap-2" aria-label="Media sosial">
              {socials.map(({ key, label, Icon }) => (
                <li key={key}>
                  <a
                    href={siteConfig.social[key]}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${label} ${siteConfig.name}`}
                    className="grid size-9 place-items-center rounded-full bg-on-dark/10 transition hover:bg-primary hover:text-on-primary"
                  >
                    <Icon className="size-5" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <nav aria-label="Menu footer">
          <h2 className="font-heading text-base font-bold">Menu</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {menu.map((m) => (
              <li key={m.href}>
                <Link href={m.href} className={linkClass}>
                  {m.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Informasi desa">
          <h2 className="font-heading text-base font-bold">Informasi desa</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {info.map((m) => (
              <li key={m.href}>
                <Link href={m.href} className={linkClass}>
                  {m.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="font-heading text-base font-bold">Kontak</h2>
          <ul className="mt-3 space-y-2.5 text-sm text-on-dark/75">
            <li className="flex gap-3">
              <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{siteConfig.address}</span>
            </li>
            {siteConfig.phone && (
              <li className="flex gap-3">
                <Phone className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <a href={`tel:${siteConfig.phone.replace(/\s/g, "")}`} className={linkClass}>
                  {siteConfig.phone}
                </a>
              </li>
            )}
            {siteConfig.email && (
              <li className="flex gap-3">
                <Mail className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <a href={`mailto:${siteConfig.email}`} className={linkClass}>
                  {siteConfig.email}
                </a>
              </li>
            )}
            <li className="flex gap-3">
              <Clock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{siteConfig.officeHours}</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-on-dark/15">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-3.5 text-xs text-on-dark/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Pemerintah {siteConfig.name}. Seluruh hak dilindungi.</p>
          <p>Layanan pengaduan masyarakat</p>
        </div>
      </div>
    </footer>
  );
}
