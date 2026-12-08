import { formatDateTime } from "@/lib/format";
import { STATUS_META, type ComplaintStatus } from "@/lib/status";

export type TimelineEvent = {
  created_at: string;
  action: string;
  note: string | null;
  to_status: ComplaintStatus | null;
};

export function eventTitle(e: TimelineEvent) {
  if (e.action === "Status diubah" && e.to_status) {
    return `Status menjadi ${STATUS_META[e.to_status].label}`;
  }
  return e.action;
}

export default function Timeline({ events }: { events: TimelineEvent[] }) {
  if (events.length === 0) {
    return <p className="text-sm text-muted">Belum ada riwayat.</p>;
  }
  return (
    <ol className="ml-2 border-l border-line">
      {events.map((e, i) => (
        <li key={`${e.created_at}-${i}`} className="relative mb-6 ml-5 last:mb-0">
          <span
            className="absolute -left-[25px] top-1.5 size-2.5 rounded-full bg-primary"
            aria-hidden="true"
          />
          <p className="font-medium">{eventTitle(e)}</p>
          {e.note && <p className="mt-0.5 text-sm text-ink/80">{e.note}</p>}
          <time dateTime={e.created_at} className="mt-0.5 block text-sm text-muted">
            {formatDateTime(e.created_at)}
          </time>
        </li>
      ))}
    </ol>
  );
}
