import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { SortLink } from "@/lib/sort";

/** Header kolom yang bisa diklik untuk mengurutkan. Panah menunjukkan urutan yang sedang dipakai. */
export default function SortHeader({ label, link, className = "" }: { label: string; link: SortLink; className?: string }) {
  const Icon = link.dir === "asc" ? ArrowUp : link.dir === "desc" ? ArrowDown : ArrowUpDown;
  return (
    <th
      scope="col"
      aria-sort={link.dir === "asc" ? "ascending" : link.dir === "desc" ? "descending" : "none"}
      className={`px-4 py-2.5 font-medium ${className}`}
    >
      <Link
        href={link.href}
        scroll={false}
        title={`Urutkan menurut ${label.toLowerCase()}`}
        className={`inline-flex items-center gap-1.5 hover:text-ink ${link.dir ? "text-ink" : ""}`}
      >
        {label}
        <Icon className={`size-3.5 ${link.dir ? "text-primary" : "text-muted/60"}`} aria-hidden="true" />
      </Link>
    </th>
  );
}
