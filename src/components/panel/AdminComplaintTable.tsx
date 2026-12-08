import DetailButton from "@/components/ui/DetailButton";
import EmptyState from "@/components/ui/EmptyState";
import SortHeader from "@/components/ui/SortHeader";
import StatusBadge from "@/components/ui/StatusBadge";
import { categoryName, formatDateShort } from "@/lib/format";
import type { SortLinks } from "@/lib/sort";
import { isLate, type ComplaintStatus } from "@/lib/status";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any;

function late(r: Row) {
  return isLate({ status: r.status as ComplaintStatus, due_date: r.due_date, sla_verification_due: r.sla_verification_due });
}

/** Kartu di HP, tabel di layar lebar. */
export default function AdminComplaintTable({ rows, empty, sort }: { rows: Row[]; empty: string; sort?: SortLinks }) {
  if (rows.length === 0) return <EmptyState>{empty}</EmptyState>;
  const th = (key: string, label: string) =>
    sort?.[key] ? (
      <SortHeader label={label} link={sort[key]} />
    ) : (
      <th scope="col" className="px-4 py-2.5 font-medium">
        {label}
      </th>
    );
  return (
    <>
      <ul className="space-y-2.5 md:hidden">
        {rows.map((r) => (
          <li key={r.id} className="rounded-card border border-line bg-surface p-3.5">
            <div className="flex items-center justify-between gap-2 text-xs text-muted">
              <span className="font-mono">{r.public_ref}</span>
              <span>{formatDateShort(r.created_at)}</span>
            </div>
            <p className="mt-1 line-clamp-2 font-medium">{r.title}</p>
            <p className="mt-0.5 text-sm text-muted">
              {categoryName(r.category)} · {r.reporter_name}
            </p>
            <div className="mt-3 flex items-center justify-between gap-2">
              <StatusBadge status={r.status as ComplaintStatus} late={late(r)} />
              <DetailButton href={`/panel/admin/pengaduan/${r.id}`} />
            </div>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-hidden rounded-card border border-line bg-surface md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line bg-canvas text-muted">
            <tr>
              {th("nomor", "Nomor")}
              {th("pengaduan", "Pengaduan")}
              {th("pelapor", "Pelapor")}
              {th("masuk", "Masuk")}
              {th("status", "Status")}
              <th className="px-4 py-2.5 text-right font-medium">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">{r.public_ref}</td>
                <td className="max-w-xs px-4 py-3">
                  <span className="line-clamp-2 font-medium">{r.title}</span>
                  <span className="text-xs text-muted">{categoryName(r.category)}</span>
                </td>
                <td className="px-4 py-3">{r.reporter_name}</td>
                <td className="whitespace-nowrap px-4 py-3">{formatDateShort(r.created_at)}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={r.status as ComplaintStatus} late={late(r)} />
                </td>
                <td className="px-4 py-3 text-right">
                  <DetailButton href={`/panel/admin/pengaduan/${r.id}`} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
