import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function DetailButton({ href, label = "Detail" }: { href: string; label?: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-field border border-primary/25 bg-primary-tint px-3 py-1.5 text-xs font-semibold text-primary-hover transition hover:bg-primary hover:text-on-primary"
    >
      {label}
      <ArrowRight className="size-3.5" aria-hidden="true" />
    </Link>
  );
}
