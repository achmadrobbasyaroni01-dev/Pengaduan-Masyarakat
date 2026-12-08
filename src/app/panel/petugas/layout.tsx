import PanelShell from "@/components/panel/PanelShell";
import type { NavItem } from "@/components/panel/PanelNav";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

const nav: NavItem[] = [
  { href: "/panel/petugas", label: "Dashboard", icon: "dashboard", exact: true },
  { href: "/panel/petugas/tugas", label: "Tugas saya", short: "Tugas", icon: "tugas" },
  { href: "/panel/petugas/riwayat", label: "Riwayat", icon: "riwayat" },
  { href: "/panel/petugas/akun", label: "Profil", icon: "akun" },
];

export default async function PetugasLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole("petugas");
  return (
    <PanelShell roleLabel="Petugas" name={profile.full_name} nav={nav}>
      {children}
    </PanelShell>
  );
}
