import PanelShell from "@/components/panel/PanelShell";
import type { NavItem } from "@/components/panel/PanelNav";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

const nav: NavItem[] = [
  { href: "/panel/admin", label: "Dashboard", icon: "dashboard", exact: true },
  { href: "/panel/admin/pengaduan", label: "Pengaduan", icon: "pengaduan" },
  { href: "/panel/admin/pengelolaan", label: "Pengelolaan", short: "Kelola", icon: "pengelolaan" },
  { href: "/panel/admin/laporan", label: "Laporan", icon: "laporan" },
  { href: "/panel/admin/akun", label: "Profil akun", short: "Akun", icon: "akun" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole("admin");
  return (
    <PanelShell roleLabel="Admin" name={profile.full_name} nav={nav}>
      {children}
    </PanelShell>
  );
}
