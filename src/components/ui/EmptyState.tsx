export default function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-card border border-dashed border-line bg-surface px-4 py-10 text-center text-sm text-muted">
      {children}
    </div>
  );
}
