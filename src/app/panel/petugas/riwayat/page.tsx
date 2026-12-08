import TaskTable from "@/components/panel/TaskTable";
import { inputClass } from "@/components/ui/fields";
import { listHistory } from "@/lib/data/petugas";

export const metadata = { title: "Riwayat Tugas" };

export default async function Riwayat({ searchParams }: { searchParams: Promise<{ dari?: string; sampai?: string }> }) {
  const sp = await searchParams;
  const rows = await listHistory(sp.dari, sp.sampai);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-extrabold tracking-tight md:text-2xl">Riwayat</h1>
        <p className="mt-0.5 text-sm text-muted">Tugas yang sudah selesai dan disetujui admin.</p>
      </header>

      <form method="get" className="flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <label htmlFor="dari" className="block text-sm font-medium">Selesai dari</label>
          <input id="dari" name="dari" type="date" defaultValue={sp.dari ?? ""} className={inputClass} />
        </div>
        <div className="space-y-1">
          <label htmlFor="sampai" className="block text-sm font-medium">Sampai</label>
          <input id="sampai" name="sampai" type="date" defaultValue={sp.sampai ?? ""} className={inputClass} />
        </div>
        <button type="submit" className="rounded-field bg-primary px-5 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover">
          Terapkan
        </button>
      </form>

      <TaskTable rows={rows} showResolved empty="Belum ada tugas selesai pada rentang ini." />
    </div>
  );
}
