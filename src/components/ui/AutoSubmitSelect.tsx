"use client";

/**
 * Dropdown dengan label di dalam kotak. Memilih satu opsi langsung mengirim form (GET),
 * jadi tidak perlu tombol terapkan. Tanpa JavaScript, tombol Cari tetap mengirim pilihannya.
 */
export default function AutoSubmitSelect({
  name,
  label,
  value,
  options,
  className = "",
}: {
  name: string;
  label: string;
  value: string;
  options: { value: string; label: string }[];
  className?: string;
}) {
  return (
    <label
      className={`flex min-w-0 items-center gap-2 rounded-field border border-line bg-surface pl-3 text-sm focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/30 ${className}`}
    >
      <span className="shrink-0 text-muted">{label}</span>
      <select
        key={value}
        name={name}
        defaultValue={value}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="min-w-0 flex-1 bg-transparent py-2.5 pr-3 text-sm font-medium text-ink focus:outline-none"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
