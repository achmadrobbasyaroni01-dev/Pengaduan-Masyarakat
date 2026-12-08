/** Grafik batang horizontal sederhana (tanpa pustaka grafik). */
export default function BarList({
  items,
  empty = "Belum ada data.",
}: {
  items: { label: string; value: number }[];
  empty?: string;
}) {
  if (items.length === 0) return <p className="text-sm text-muted">{empty}</p>;
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <ul className="space-y-2.5">
      {items.map((i) => (
        <li key={i.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate">{i.label}</span>
            <span className="font-semibold tabular-nums">{i.value.toLocaleString("id-ID")}</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-primary-tint">
            <div className="h-full rounded-full bg-primary/70" style={{ width: `${Math.max(4, (i.value / max) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
