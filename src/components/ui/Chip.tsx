/** Penanda status singkat: on = aktif/tampil, off = nonaktif/disembunyikan. */
export default function Chip({ on, children }: { on: boolean; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        on ? "border-status-done/30 bg-status-done/10" : "border-line bg-canvas text-muted"
      }`}
    >
      {children}
    </span>
  );
}
