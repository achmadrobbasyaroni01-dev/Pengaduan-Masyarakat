import { MapPin } from "lucide-react";
import DetailButton from "@/components/ui/DetailButton";
import DueText from "@/components/ui/DueText";
import EmptyState from "@/components/ui/EmptyState";
import SortHeader from "@/components/ui/SortHeader";
import StatusBadge from "@/components/ui/StatusBadge";
import { formatDateShort } from "@/lib/format";
import type { SortLinks } from "@/lib/sort";
import { isLate, type ComplaintStatus } from "@/lib/status";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any;

export default function TaskTable({
  rows,
  empty,
  showResolved = false,
  sort,
}: {
  rows: Row[];
  empty: string;
  showResolved?: boolean;
  sort?: SortLinks;
}) {
  if (rows.length === 0) return <EmptyState>{empty}</EmptyState>;
  const th = (key: string, label: string) =>
    sort?.[key] ? (
      <SortHeader label={label} link={sort[key]} />
    ) : (
      <th scope="col" className="px-4 py-2.5 font-medium">
        {label}
      </th>
    );

  const when = (r: Row) =>
    showResolved ? (
      <span className="text-muted">Selesai {r.resolved_at ? formatDateShort(r.resolved_at) : "-"}</span>
    ) : r.due_date ? (
      <DueText date={r.due_date} />
    ) : (
      <span className="text-muted">Tenggat belum ditetapkan</span>
    );
  const lateOf = (r: Row) => isLate({ status: r.status as ComplaintStatus, due_date: r.due_date });

  return (
    <>
      <ul className="space-y-2.5 md:hidden">
        {rows.map((r) => (
          <li key={r.id} className="rounded-card border border-line bg-surface p-3.5">
            <p className="font-mono text-xs text-muted">{r.public_ref}</p>
            <p className="mt-1 line-clamp-2 font-medium">{r.title}</p>
            <p className="mt-1 flex items-start gap-1.5 text-sm text-muted">
              <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              <span className="line-clamp-1">{r.location_text}</span>
            </p>
            <p className="mt-1.5 text-sm">{when(r)}</p>
            <div className="mt-3 flex items-center justify-between gap-2">
              <StatusBadge status={r.status as ComplaintStatus} late={lateOf(r)} />
              <DetailButton href={`/panel/petugas/tugas/${r.id}`} />
            </div>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-hidden rounded-card border border-line bg-surface md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line bg-canvas text-muted">
            <tr>
              {th("nomor", "Nomor")}
              {th("tugas", "Tugas")}
              {th("tenggat", showResolved ? "Selesai" : "Tenggat")}
              {th("status", "Status")}
              <th className="px-4 py-2.5 text-right font-medium">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">{r.public_ref}</td>
                <td className="max-w-sm px-4 py-3">
                  <span className="line-clamp-2 font-medium">{r.title}</span>
                  <span className="line-clamp-1 text-xs text-muted">{r.location_text}</span>
                </td>
                <td className="px-4 py-3">{when(r)}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={r.status as ComplaintStatus} late={lateOf(r)} />
                </td>
                <td className="px-4 py-3 text-right">
                  <DetailButton href={`/panel/petugas/tugas/${r.id}`} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
