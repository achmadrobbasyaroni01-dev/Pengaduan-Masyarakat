"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, CircleUser, ClipboardList, History, Inbox, LayoutDashboard, Settings } from "lucide-react";

const ICONS = {
  dashboard: LayoutDashboard,
  pengaduan: Inbox,
  tugas: ClipboardList,
  riwayat: History,
  pengelolaan: Settings,
  laporan: BarChart3,
  akun: CircleUser,
};

/** short = label pendek untuk menu bawah di HP. */
export type NavItem = { href: string; label: string; short?: string; icon: keyof typeof ICONS; exact?: boolean };

function useActive(items: NavItem[]) {
  const pathname = usePathname() ?? "";
  return (item: NavItem) => (item.exact ? pathname === item.href : pathname.startsWith(item.href));
}

/** Menu samping (layar lebar). */
export default function PanelNav({ items }: { items: NavItem[] }) {
  const isActive = useActive(items);
  return (
    <nav aria-label="Menu panel" className="flex flex-col gap-1 px-3">
      {items.map((item) => {
        const Icon = ICONS[item.icon];
        const active = isActive(item);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-2.5 rounded-field px-3 py-2 text-sm transition ${
              active
                ? "bg-surface font-semibold text-ink shadow-sm ring-1 ring-primary/15"
                : "font-medium text-ink/75 hover:bg-surface/70 hover:text-ink"
            }`}
          >
            <Icon className={`size-4 ${active ? "text-primary" : "text-primary-hover/70"}`} aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Menu bawah (HP). */
export function PanelBottomNav({ items }: { items: NavItem[] }) {
  const isActive = useActive(items);
  return (
    <nav
      aria-label="Menu panel"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] print:hidden md:hidden"
    >
      <ul className="grid h-14" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((item) => {
          const Icon = ICONS[item.icon];
          const active = isActive(item);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className="flex h-full flex-col items-center justify-center gap-0.5 text-[11px]"
              >
                <span className={`rounded-full px-4 py-0.5 ${active ? "bg-primary-tint" : ""}`}>
                  <Icon className={`size-5 ${active ? "text-primary" : "text-muted"}`} aria-hidden="true" />
                </span>
                <span className={active ? "font-semibold text-ink" : "text-muted"}>{item.short ?? item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
