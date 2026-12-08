import TaskTable from "@/components/panel/TaskTable";
import AutoSubmitSelect from "@/components/ui/AutoSubmitSelect";
import { PETUGAS_SORT_KEYS, listTasks } from "@/lib/data/petugas";
import { buildSortLinks, parseSort, sortValue } from "@/lib/sort";
import { PETUGAS_TABS } from "@/lib/status";

export const metadata = { title: "Tugas Saya" };

const DEFAULT_SORT = { key: "tenggat", dir: "asc" } as const;

const SORT_OPTIONS = [
  { value: "tenggat-asc", label: "Tenggat: terdekat" },
  { value: "tenggat-desc", label: "Tenggat: terjauh" },
  { value: "status-asc", label: "Status: awal ke akhir" },
  { value: "status-desc", label: "Status: akhir ke awal" },
  { value: "nomor-asc", label: "Nomor: kecil ke besar" },
  { value: "nomor-desc", label: "Nomor: besar ke kecil" },
  { value: "tugas-asc", label: "Tugas: A ke Z" },
  { value: "tugas-desc", label: "Tugas: Z ke A" },
];

export default async function TugasSaya({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; urut?: string }>;
}) {
  const sp = await searchParams;
  const sort = parseSort(sp.urut, PETUGAS_SORT_KEYS, DEFAULT_SORT);
  const { rows, tab, counts } = await listTasks(sp.tab ?? "semua", sort);
  const sortLinks = buildSortLinks(sort, PETUGAS_SORT_KEYS, (urut) => `/panel/petugas/tugas?tab=${tab.key}&urut=${urut}`);

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-xl font-extrabold tracking-tight md:text-2xl">Tugas saya</h1>
        <p className="mt-0.5 text-sm text-muted">
          {rows.length} tugas{tab.key === "semua" ? "" : ` dengan status ${tab.label.toLowerCase()}`}.
        </p>
      </header>

      <form method="get" className="flex flex-wrap gap-2">
        <AutoSubmitSelect
          name="tab"
          label="Status"
          value={tab.key}
          options={PETUGAS_TABS.map((t) => ({ value: t.key, label: `${t.label} (${counts[t.key] ?? 0})` }))}
          className="flex-1 md:w-64 md:flex-none"
        />
        {/* Tersembunyi di layar lebar (urutan lewat header kolom), tetap terkirim agar urutan tidak hilang */}
        <AutoSubmitSelect name="urut" label="Urutkan" value={sortValue(sort)} options={SORT_OPTIONS} className="flex-1 md:hidden" />
      </form>

      <TaskTable rows={rows} empty="Tidak ada tugas yang cocok." sort={sortLinks} />
    </div>
  );
}
