import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Hourglass,
  Pause,
  RotateCcw,
  ScanSearch,
  Wrench,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { STATUS_META, TONES, type ComplaintStatus } from "@/lib/status";

const ICONS: Record<ComplaintStatus, LucideIcon> = {
  menunggu_verifikasi: Clock,
  sedang_diverifikasi: ScanSearch,
  ditolak: XCircle,
  diterima: BadgeCheck,
  menunggu_penugasan: Hourglass,
  menunggu_musyawarah: Pause,
  menunggu_anggaran: Pause,
  sedang_dikerjakan: Wrench,
  menunggu_validasi: ClipboardCheck,
  perlu_perbaikan: RotateCcw,
  selesai: CheckCircle2,
};

/** Badge selalu memakai ikon + teks, tidak hanya warna. */
export default function StatusBadge({
  status,
  late = false,
}: {
  status: ComplaintStatus;
  late?: boolean;
}) {
  const meta = STATUS_META[status];
  const tone = TONES[meta.tone];
  const Icon = ICONS[status];

  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium text-ink ${tone.box}`}
      >
        <Icon className={`size-3.5 ${tone.icon}`} aria-hidden="true" />
        {meta.label}
      </span>
      {late && (
        <span className="inline-flex items-center gap-1 rounded-full bg-status-late px-2.5 py-1 text-xs font-semibold text-on-primary">
          <AlertTriangle className="size-3.5" aria-hidden="true" />
          Terlambat
        </span>
      )}
    </span>
  );
}
