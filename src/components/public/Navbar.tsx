"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Landmark } from "lucide-react";
import { siteConfig } from "@/config/site";

const links = [
  { href: "/", label: "Beranda" },
  { href: "/laporan", label: "Laporan" },
];

export default function Navbar() {
  const pathname = usePathname() ?? "";
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-2.5">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-field bg-primary text-on-primary">
            <Landmark className="size-5" aria-hidden="true" />
          </span>
          <span className="font-heading text-base font-bold leading-tight">{siteConfig.name}</span>
        </Link>

        <nav aria-label="Menu utama" className="flex items-center gap-1">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={isActive(l.href) ? "page" : undefined}
              className={`rounded-field px-3 py-2 text-sm hover:bg-primary-tint ${
                isActive(l.href) ? "bg-primary-tint font-semibold" : "font-medium"
              }`}
            >
              {l.label}
            </Link>
          ))}
          <Link
            href="/pengaduan"
            className="ml-2 rounded-field bg-primary px-3.5 py-1.5 text-sm font-semibold text-on-primary hover:bg-primary-hover"
          >
            Ajukan Pengaduan
          </Link>
        </nav>
      </div>
    </header>
  );
}
