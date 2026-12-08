import Link from "next/link";
import CategorySection from "./CategorySection";
import DivisionSection from "./DivisionSection";
import HolidaySection from "./HolidaySection";
import StaffSection from "./StaffSection";

export const metadata = { title: "Pengelolaan" };

const TABS = [
  { key: "petugas", label: "Akun petugas" },
  { key: "divisi", label: "Divisi" },
  { key: "kategori", label: "Kategori pengaduan" },
  { key: "libur", label: "Hari libur" },
];

export default async function Pengelolaan({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; q?: string; status?: string; urut?: string; tahun?: string }>;
}) {
  const sp = await searchParams;
  const tab = TABS.find((t) => t.key === sp.tab)?.key ?? "petugas";

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-xl font-extrabold tracking-tight md:text-2xl">Pengelolaan</h1>
        <p className="mt-0.5 text-sm text-muted">Atur akun petugas, divisi, kategori, dan hari libur untuk perhitungan SLA.</p>
      </header>

      <nav aria-label="Bagian pengelolaan" className="flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/panel/admin/pengelolaan?tab=${t.key}`}
            aria-current={t.key === tab ? "page" : undefined}
            className={`-mb-px shrink-0 border-b-2 px-4 py-2.5 text-sm ${
              t.key === tab ? "border-primary font-semibold" : "border-transparent font-medium text-muted hover:text-ink"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {tab === "petugas" && <StaffSection sp={sp} />}
      {tab === "divisi" && <DivisionSection sp={sp} />}
      {tab === "kategori" && <CategorySection sp={sp} />}
      {tab === "libur" && <HolidaySection sp={sp} />}
    </div>
  );
}
