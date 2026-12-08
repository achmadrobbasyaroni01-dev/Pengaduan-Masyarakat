import { CheckCircle2, Clock, Inbox, Wrench } from "lucide-react";

type Stats = { total: number; selesai: number; diproses: number; menunggu: number };

export default function StatsStrip({ stats }: { stats: Stats }) {
  const items = [
    { label: "Laporan masuk", value: stats.total, Icon: Inbox, tone: "bg-primary-tint text-primary-hover" },
    { label: "Sudah selesai", value: stats.selesai, Icon: CheckCircle2, tone: "bg-status-done/10 text-status-done" },
    { label: "Sedang diproses", value: stats.diproses, Icon: Wrench, tone: "bg-status-progress/10 text-status-progress" },
    { label: "Menunggu verifikasi", value: stats.menunggu, Icon: Clock, tone: "bg-status-queue/10 text-status-queue" },
  ];

  return (
    <section aria-label="Statistik laporan" className="relative z-10 -mt-9 px-4 md:-mt-12">
      <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-px overflow-hidden rounded-3xl bg-line shadow-xl shadow-ink/10 ring-1 ring-line md:grid-cols-4">
        {items.map(({ label, value, Icon, tone }) => (
          <div key={label} className="flex flex-col-reverse gap-1.5 bg-surface p-4 md:p-5">
            <dt className="text-xs text-muted md:text-sm">{label}</dt>
            <dd className="flex items-center gap-3">
              <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${tone}`}>
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <span className="font-heading text-2xl font-extrabold leading-none md:text-3xl">
                {value.toLocaleString("id-ID")}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
