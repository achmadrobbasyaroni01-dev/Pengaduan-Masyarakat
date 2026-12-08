import { ChevronDown } from "lucide-react";
import PhotoGrid from "@/components/ui/PhotoGrid";
import { eventTitle, type TimelineEvent } from "@/components/ui/Timeline";
import { formatDateTime } from "@/lib/format";

export type ProgressEvent = TimelineEvent & {
  id: string;
  is_public: boolean;
  photos: { path: string; url: string }[];
};

/**
 * Linimasa untuk pemegang kode tiket. Setiap aktivitas yang punya catatan atau foto
 * bisa dibuka (tanpa JavaScript). Yang terbaru di atas, dan aktivitas terbaru yang ada isinya
 * terbuka lebih dulu.
 */
export default function ProgressTimeline({ events }: { events: ProgressEvent[] }) {
  if (events.length === 0) return <p className="text-sm text-muted">Belum ada riwayat.</p>;
  const list = [...events].reverse();
  const hasDetail = (e: ProgressEvent) => !!e.note || e.photos.length > 0;
  const firstOpen = list.findIndex(hasDetail);

  return (
    <ol className="ml-2 border-l border-line">
      {list.map((e, i) => (
        <li key={e.id} className="relative mb-5 ml-5 last:mb-0">
          <span
            className={`absolute -left-[25px] top-1.5 size-2.5 rounded-full ${
              e.is_public ? "bg-primary" : "border-2 border-primary bg-surface"
            }`}
            aria-hidden="true"
          />

          {hasDetail(e) ? (
            <details open={i === firstOpen} className="group">
              <summary className="flex cursor-pointer list-none items-start justify-between gap-3 [&::-webkit-details-marker]:hidden">
                <span>
                  <span className="font-medium">{eventTitle(e)}</span>
                  {e.photos.length > 0 && (
                    <span className="ml-2 rounded-full bg-primary-tint px-2 py-0.5 text-xs text-primary-hover">
                      {e.photos.length} foto
                    </span>
                  )}
                </span>
                <ChevronDown className="mt-1 size-4 shrink-0 text-muted transition group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="mt-2 space-y-3">
                {e.note && <p className="whitespace-pre-line text-sm text-ink/80">{e.note}</p>}
                {e.photos.length > 0 && (
                  <div className="max-w-md">
                    <PhotoGrid photos={e.photos} label={`Foto ${eventTitle(e)}`} />
                  </div>
                )}
              </div>
            </details>
          ) : (
            <p className="font-medium">{eventTitle(e)}</p>
          )}

          <p className="mt-0.5 text-sm text-muted">
            <time dateTime={e.created_at}>{formatDateTime(e.created_at)}</time>
            {!e.is_public && (
              <span className="ml-2 rounded-full border border-line px-2 py-0.5 text-xs">Hanya terlihat dengan kode tiket</span>
            )}
          </p>
        </li>
      ))}
    </ol>
  );
}
