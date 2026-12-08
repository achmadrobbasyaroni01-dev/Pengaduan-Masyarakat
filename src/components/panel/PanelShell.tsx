import { Landmark, LogOut } from "lucide-react";
import { siteConfig } from "@/config/site";
import { signOut } from "@/app/panel/actions";
import PanelNav, { PanelBottomNav, type NavItem } from "./PanelNav";

export default function PanelShell({
  roleLabel,
  name,
  nav,
  children,
}: {
  roleLabel: string;
  name: string;
  nav: NavItem[];
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-canvas md:grid md:grid-cols-[14.5rem_1fr]">
      {/* Menu samping: layar lebar */}
      <aside className="hidden border-r border-primary/10 bg-linear-to-b from-primary-tint to-primary-tint/40 print:hidden md:sticky md:top-0 md:flex md:h-screen md:flex-col">
        <div className="flex items-center gap-2.5 px-4 py-4">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-on-primary">
            <Landmark className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-heading text-sm font-bold leading-tight">{siteConfig.name}</p>
            <p className="text-xs text-primary-hover">Panel {roleLabel}</p>
          </div>
        </div>
        <PanelNav items={nav} />
        <div className="mt-auto border-t border-primary/10 px-4 py-4">
          <p className="truncate text-sm font-medium">{name}</p>
          <form action={signOut} className="mt-1.5">
            <button type="submit" className="inline-flex items-center gap-2 text-sm font-medium text-ink/70 hover:text-ink">
              <LogOut className="size-4" aria-hidden="true" />
              Keluar
            </button>
          </form>
        </div>
      </aside>

      <div className="min-w-0">
        {/* Bilah atas: HP */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line bg-surface/95 px-4 py-2.5 backdrop-blur print:hidden md:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-on-primary">
              <Landmark className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 leading-tight">
              <p className="text-sm font-bold">Panel {roleLabel}</p>
              <p className="truncate text-xs text-muted">{name}</p>
            </div>
          </div>
          <form action={signOut}>
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-field px-2 py-1.5 text-sm font-medium text-muted hover:text-ink">
              <LogOut className="size-4" aria-hidden="true" />
              Keluar
            </button>
          </form>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 pb-32 pt-5 print:p-0 md:px-8 md:py-7">{children}</main>
        <PanelBottomNav items={nav} />
      </div>
    </div>
  );
}
