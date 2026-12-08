import { Download } from "lucide-react";
import BarList from "@/components/ui/BarList";
import PrintButton from "@/components/panel/PrintButton";
import { inputClass } from "@/components/ui/fields";
import { fetchReportRows, resolveRange, summarize } from "@/lib/data/report";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Laporan" };

const card = "rounded-card border border-line bg-surface p-5 print:break-inside-avoid";
const fmtDays = (d: number | null) => (d === null ? "-" : `${d.toLocaleString("id-ID", { maximumFractionDigits: 1 })} hari`);

function GroupTable({ title, rows }: { title: string; rows: ReturnType<typeof summarize>["divisions"] }) {
  return (
    <section className={card}>
      <h2 className="mb-3 text-lg font-bold">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-muted">Belum ada data penugasan pada rentang ini.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[28rem] text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <th className="py-2 pr-3 font-medium">Nama</th>
                <th className="px-3 py-2 text-right font-medium">Ditugaskan</th>
                <th className="px-3 py-2 text-right font-medium">Selesai</th>
                <th className="px-3 py-2 text-right font-medium">Terlambat</th>
                <th className="py-2 pl-3 text-right font-medium">Rata-rata selesai</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((g) => (
                <tr key={g.label}>
                  <td className="py-2 pr-3 font-medium">{g.label}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{g.total}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{g.selesai}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{g.late}</td>
                  <td className="py-2 pl-3 text-right tabular-nums">{fmtDays(g.avgDays)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default async function LaporanAdmin({ searchParams }: { searchParams: Promise<{ dari?: string; sampai?: string }> }) {
  const sp = await searchParams;
  const { dari, sampai } = resolveRange(sp.dari, sp.sampai);
  const rows = await fetchReportRows(dari, sampai);
  const s = summarize(rows);
  const exportHref = `/panel/admin/laporan/export?dari=${dari}&sampai=${sampai}`;

  const tiles = [
    { label: "Pengaduan masuk", value: s.total.toLocaleString("id-ID") },
    { label: "Selesai", value: s.selesai.toLocaleString("id-ID") },
    { label: "Ditolak", value: s.ditolak.toLocaleString("id-ID") },
    { label: "Rata-rata waktu selesai", value: fmtDays(s.avgDays) },
    { label: "Terlambat saat ini", value: s.late.toLocaleString("id-ID") },
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Laporan</h1>
          <p className="mt-1 text-muted">
            Pengaduan masuk {formatDate(`${dari}T12:00:00+07:00`)} sampai {formatDate(`${sampai}T12:00:00+07:00`)}.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <a
            href={exportHref}
            className="inline-flex items-center gap-2 rounded-field border border-line bg-surface px-4 py-2 text-sm font-semibold hover:bg-primary-tint"
          >
            <Download className="size-4" aria-hidden="true" />
            Unduh CSV
          </a>
          <PrintButton />
        </div>
      </header>

      <form method="get" className="flex flex-wrap items-end gap-3 print:hidden">
        <div className="space-y-1">
          <label htmlFor="dari" className="block text-sm font-medium">Dari tanggal</label>
          <input id="dari" name="dari" type="date" defaultValue={dari} className={inputClass} />
        </div>
        <div className="space-y-1">
          <label htmlFor="sampai" className="block text-sm font-medium">Sampai tanggal</label>
          <input id="sampai" name="sampai" type="date" defaultValue={sampai} className={inputClass} />
        </div>
        <button type="submit" className="rounded-field bg-primary px-5 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover">
          Terapkan
        </button>
      </form>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:grid-cols-5">
        {tiles.map((t) => (
          <div key={t.label}>
            <dt className="text-sm text-muted">{t.label}</dt>
            <dd className="mt-0.5 font-heading text-2xl font-bold">{t.value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className={card}>
          <h2 className="mb-4 text-lg font-bold">Menurut status</h2>
          <BarList items={s.byStatus} empty="Belum ada pengaduan pada rentang ini." />
        </section>
        <section className={card}>
          <h2 className="mb-4 text-lg font-bold">Menurut kategori</h2>
          <BarList items={s.byCategory} empty="Belum ada pengaduan pada rentang ini." />
        </section>
      </div>

      <GroupTable title="Kinerja divisi" rows={s.divisions} />
      <GroupTable title="Kinerja petugas" rows={s.staff} />

      <p className="text-xs text-muted">
        Waktu selesai dihitung dari pengaduan masuk sampai disetujui admin. "Terlambat" dihitung per hari ini dari tenggat verifikasi
        atau tenggat penyelesaian. Data dibatasi 5.000 pengaduan per laporan. CSV tidak memuat data pelapor maupun kode tiket.
      </p>
    </div>
  );
}
