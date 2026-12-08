import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import AdminComplaintTable from "@/components/panel/AdminComplaintTable";
import BarList from "@/components/ui/BarList";
import { formatDateTime } from "@/lib/format";
import {
  getAdminSummary,
  getLateComplaints,
  getMonthlyIntake,
  getRecentActivity,
  getRecentComplaints,
} from "@/lib/data/panel";

export const metadata = { title: "Dashboard Admin" };

export default async function AdminDashboard() {
  const [summary, late, recent, monthly, activity] = await Promise.all([
    getAdminSummary(),
    getLateComplaints(),
    getRecentComplaints(5),
    getMonthlyIntake(6),
    getRecentActivity(5),
  ]);

  const items = [
    { label: "Perlu verifikasi", value: summary.verifikasi, href: "/panel/admin/pengaduan?tab=verifikasi" },
    { label: "Menunggu penugasan", value: summary.penugasan, href: "/panel/admin/pengaduan?tab=penugasan" },
    { label: "Dalam pengerjaan", value: summary.proses, href: "/panel/admin/pengaduan?tab=proses" },
    { label: "Menunggu validasi", value: summary.validasi, href: "/panel/admin/pengaduan?tab=validasi" },
    { label: "Selesai", value: summary.selesai, href: "/panel/admin/pengaduan?tab=selesai" },
  ];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-xl font-extrabold tracking-tight md:text-2xl">Dashboard</h1>
        <p className="mt-0.5 text-sm text-muted">Ringkasan pengaduan yang perlu perhatian.</p>
      </header>

      <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
        {items.map((i) => (
          <li key={i.label} className="last:col-span-2 sm:last:col-span-1">
            <Link
              href={i.href}
              className="block rounded-card border border-line bg-surface p-3.5 transition hover:border-primary/40 hover:bg-primary-tint/50"
            >
              <span className="block text-xs text-muted">{i.label}</span>
              <span className="mt-0.5 block font-heading text-2xl font-bold">{i.value.toLocaleString("id-ID")}</span>
            </Link>
          </li>
        ))}
      </ul>

      {late.length > 0 && (
        <section>
          <h2 className="mb-2.5 flex items-center gap-2 text-base font-bold">
            <AlertTriangle className="size-4 text-status-late" aria-hidden="true" />
            Melewati tenggat ({late.length})
          </h2>
          <AdminComplaintTable rows={late} empty="" />
        </section>
      )}

      <section>
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="text-base font-bold">Pengaduan terbaru</h2>
          <Link href="/panel/admin/pengaduan" className="text-sm font-medium text-primary-hover hover:underline">
            Lihat semua
          </Link>
        </div>
        <AdminComplaintTable rows={recent} empty="Belum ada pengaduan masuk." />
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-card border border-line bg-surface p-4">
          <h2 className="mb-3 text-base font-bold">Pengaduan masuk, 6 bulan terakhir</h2>
          <BarList items={monthly.map((m) => ({ label: m.label, value: m.value }))} />
        </section>

        <section className="rounded-card border border-line bg-surface p-4">
          <h2 className="mb-2 text-base font-bold">Aktivitas terbaru</h2>
          {activity.length === 0 ? (
            <p className="text-sm text-muted">Belum ada aktivitas.</p>
          ) : (
            <ul className="divide-y divide-line">
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {activity.map((a: any) => {
                const c = Array.isArray(a.complaint) ? a.complaint[0] : a.complaint;
                return (
                  <li key={a.id} className="py-2">
                    <p className="text-sm">
                      <span className="font-medium">{a.action}</span>
                      {c?.public_ref && (
                        <>
                          {" "}
                          <Link href={`/panel/admin/pengaduan/${a.complaint_id}`} className="font-mono text-xs text-primary-hover hover:underline">
                            {c.public_ref}
                          </Link>
                        </>
                      )}
                    </p>
                    <p className="text-xs text-muted">
                      {a.actor_label} · {formatDateTime(a.created_at)}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
