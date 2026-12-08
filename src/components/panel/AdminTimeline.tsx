import ClampText from "@/components/ui/ClampText";
import PhotoGrid from "@/components/ui/PhotoGrid";
import { formatDateTime } from "@/lib/format";

type AdminEvent = {
  id: string;
  created_at: string;
  actor_label: string;
  action: string;
  note: string | null;
  is_public: boolean;
  owner_visible?: boolean;
  photos?: { path: string; url: string }[];
};

/** Riwayat lengkap untuk admin dan petugas. Yang terbaru di atas. */
export default function AdminTimeline({ events }: { events: AdminEvent[] }) {
  if (events.length === 0) return <p className="text-sm text-muted">Belum ada riwayat.</p>;
  const list = [...events].reverse();

  return (
    <ol className="ml-1.5 border-l border-line">
      {list.map((e) => (
        <li key={e.id} className="relative mb-4 ml-4 last:mb-0">
          <span
            className={`absolute -left-[21px] top-1.5 size-2.5 rounded-full ring-4 ring-surface ${e.is_public ? "bg-primary" : "bg-muted"}`}
            aria-hidden="true"
          />
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <p className="text-sm font-medium">{e.action}</p>
            {!e.is_public && (
              <span className="rounded-full border border-line bg-canvas px-2 py-0.5 text-xs text-muted">
                {e.owner_visible ? "Terlihat pelapor" : "Internal"}
              </span>
            )}
          </div>
          {e.note && <ClampText text={e.note} className="mt-0.5 text-sm text-ink/80" />}
          {e.photos && e.photos.length > 0 && (
            <div className="mt-2 max-w-sm">
              <PhotoGrid photos={e.photos} label={`Foto ${e.action}`} />
            </div>
          )}
          <p className="mt-0.5 text-xs text-muted">
            {e.actor_label} · <time dateTime={e.created_at}>{formatDateTime(e.created_at)}</time>
          </p>
        </li>
      ))}
    </ol>
  );
}
