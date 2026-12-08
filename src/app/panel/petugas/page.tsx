import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import TaskTable from "@/components/panel/TaskTable";
import { requireRole } from "@/lib/auth";
import { getTaskOverview } from "@/lib/data/petugas";

export const metadata = { title: "Dashboard Petugas" };

export default async function PetugasDashboard() {
  const profile = await requireRole("petugas");
  const o = await getTaskOverview();

  const tiles = [
    { label: "Tugas baru", value: o.baru, href: "/panel/petugas/tugas?tab=baru" },
    { label: "Sedang dikerjakan", value: o.proses, href: "/panel/petugas/tugas?tab=proses" },
    { label: "Perlu perbaikan", value: o.perbaikan, href: "/panel/petugas/tugas?tab=perbaikan" },
    { label: "Menunggu validasi", value: o.validasi, href: "/panel/petugas/tugas?tab=validasi" },
  ];

  // Tugas yang perlu perhatian lebih dulu; sisanya masuk "Tugas terbaru" tanpa duplikat.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const attention = [...o.late, ...o.soon] as any[];
  const seen = new Set(attention.map((r) => r.id));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const latest = (o.latest as any[]).filter((r) => !seen.has(r.id));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-extrabold tracking-tight md:text-2xl">Halo, {profile.full_name}</h1>
        <p className="mt-0.5 text-sm text-muted">Ringkasan tugas yang ditugaskan kepadamu.</p>
      </header>

      <ul className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {tiles.map((t) => (
          <li key={t.label}>
            <Link
              href={t.href}
              className="block rounded-card border border-line bg-surface p-3.5 transition hover:border-primary/40 hover:bg-primary-tint/50"
            >
              <span className="block text-xs text-muted">{t.label}</span>
              <span className="mt-0.5 block font-heading text-2xl font-bold">{t.value.toLocaleString("id-ID")}</span>
            </Link>
          </li>
        ))}
      </ul>

      {attention.length > 0 && (
        <section>
          <h2 className="mb-2.5 flex items-center gap-2 text-base font-bold">
            <AlertTriangle className="size-4 text-status-late" aria-hidden="true" />
            Perlu segera dikerjakan ({attention.length})
          </h2>
          <TaskTable rows={attention} empty="" />
        </section>
      )}

      <section>
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="text-base font-bold">Tugas terbaru</h2>
          <Link href="/panel/petugas/tugas" className="text-sm font-medium text-primary-hover hover:underline">
            Lihat semua
          </Link>
        </div>
        <TaskTable
          rows={latest}
          empty={
            attention.length > 0
              ? "Tidak ada tugas lain."
              : "Belum ada tugas. Tugas muncul di sini setelah admin menugaskan pengaduan kepadamu."
          }
        />
      </section>
    </div>
  );
}
