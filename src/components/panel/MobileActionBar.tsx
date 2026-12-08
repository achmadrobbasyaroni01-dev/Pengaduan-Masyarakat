/** Bilah aksi yang menempel di atas menu bawah. Hanya tampil di HP. */
export default function MobileActionBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 border-t border-line bg-surface/95 px-4 py-2.5 backdrop-blur print:hidden md:hidden">
      {children}
    </div>
  );
}
