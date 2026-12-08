import { Search } from "lucide-react";

/** Formulir GET biasa: tetap berfungsi tanpa JavaScript. */
export default function TrackForm({
  defaultValue = "",
  tone = "default",
}: {
  defaultValue?: string;
  tone?: "default" | "onDark";
}) {
  const button =
    tone === "onDark"
      ? "bg-surface text-primary-hover hover:bg-primary-tint"
      : "bg-primary text-on-primary hover:bg-primary-hover";
  return (
    <form action="/lacak" method="get" className="flex w-full flex-col gap-2 sm:flex-row">
      <label htmlFor="kode" className="sr-only">
        Kode tiket
      </label>
      <input
        id="kode"
        name="kode"
        defaultValue={defaultValue}
        required
        autoComplete="off"
        spellCheck={false}
        placeholder="TKT-XXXX-XXXX-XXXX"
        className="w-full rounded-field border border-line bg-surface px-3 py-2.5 font-mono text-sm uppercase placeholder:normal-case placeholder:text-muted/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
      />
      <button
        type="submit"
        className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-field px-4 py-2.5 text-sm font-semibold ${button}`}
      >
        <Search className="size-4" aria-hidden="true" />
        Lacak laporan
      </button>
    </form>
  );
}
