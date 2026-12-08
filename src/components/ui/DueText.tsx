import { daysLeft, dueText, formatDateShort } from "@/lib/format";

/** Tenggat dengan sisa hari. Merah bila lewat, oranye bila dua hari lagi atau kurang. */
export default function DueText({ date, prefix = "Tenggat" }: { date: string; prefix?: string }) {
  const d = daysLeft(date);
  const tone = d < 0 ? "font-medium text-status-late" : d <= 2 ? "font-medium text-status-progress" : "text-muted";
  return (
    <span className={tone}>
      {prefix} {formatDateShort(date)} · {dueText(date)}
    </span>
  );
}
