import { Plus } from "lucide-react";
import ActionForm from "@/components/panel/ActionForm";
import ManageToolbar from "@/components/panel/ManageToolbar";
import EmptyState from "@/components/ui/EmptyState";
import Labeled from "@/components/ui/Labeled";
import Modal from "@/components/ui/Modal";
import SortHeader from "@/components/ui/SortHeader";
import { inputClass } from "@/components/ui/fields";
import { listHolidays } from "@/lib/data/management";
import { formatDate } from "@/lib/format";
import { todayWib } from "@/lib/sla";
import { buildSortLinks, parseSort, sortValue } from "@/lib/sort";
import { addHoliday, deleteHoliday } from "./actions";

const KEYS = ["tanggal", "nama"];
const SORT_OPTIONS = [
  { value: "tanggal-asc", label: "Tanggal: terlama" },
  { value: "tanggal-desc", label: "Tanggal: terbaru" },
  { value: "nama-asc", label: "Nama: A ke Z" },
  { value: "nama-desc", label: "Nama: Z ke A" },
];

const dayName = (ymd: string) =>
  new Intl.DateTimeFormat("id-ID", { weekday: "long", timeZone: "UTC" }).format(new Date(`${ymd}T00:00:00Z`));

function DeleteForm({ h }: { h: { date: string; name: string } }) {
  return (
    <ActionForm
      inline
      action={deleteHoliday}
      submitLabel="Hapus"
      tone="danger"
      confirmMessage={`Hapus hari libur "${h.name}"? Perhitungan tenggat baru akan menganggap tanggal ini hari kerja.`}
    >
      <input type="hidden" name="date" value={h.date} />
    </ActionForm>
  );
}

export default async function HolidaySection({ sp }: { sp: { tahun?: string; urut?: string } }) {
  const all = await listHolidays();
  const years = [...new Set(all.map((h) => h.date.slice(0, 4)))].sort().reverse();
  const current = todayWib().slice(0, 4);
  // Bawaan: tahun berjalan bila sudah ada datanya, kalau belum tampilkan semua tahun.
  const year = sp.tahun === "semua" || years.includes(sp.tahun ?? "") ? (sp.tahun as string) : years.includes(current) ? current : "semua";

  const sort = parseSort(sp.urut, KEYS, { key: "tanggal", dir: "asc" });
  const dir = sort.dir === "asc" ? 1 : -1;
  const rows = all
    .filter((h) => year === "semua" || h.date.startsWith(year))
    .sort((a, b) => {
      const c = sort.key === "nama" ? a.name.localeCompare(b.name, "id") : a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
      return c * dir || (a.date < b.date ? -1 : 1);
    });
  const links = buildSortLinks(sort, KEYS, (urut) => `/panel/admin/pengelolaan?tab=libur&tahun=${year}&urut=${urut}`);

  return (
    <div className="space-y-4">
      <ManageToolbar
        tab="libur"
        filter={{
          name: "tahun",
          label: "Tahun",
          value: year,
          options: [
            { value: "semua", label: `Semua tahun (${all.length})` },
            ...years.map((y) => ({ value: y, label: `${y} (${all.filter((h) => h.date.startsWith(y)).length})` })),
          ],
        }}
        sort={{ value: sortValue(sort), options: SORT_OPTIONS }}
        action={
          <Modal
            tone="primary"
            trigger={
              <>
                <Plus className="size-4" aria-hidden="true" />
                Tambah hari libur
              </>
            }
            title="Tambah hari libur"
            description="Dipakai untuk menghitung tenggat verifikasi dan penyelesaian. Tenggat yang sudah berjalan tidak berubah."
          >
            <ActionForm action={addHoliday} submitLabel="Simpan" closeOnDone>
              <Labeled id="h-date" label="Tanggal">
                <input id="h-date" name="date" type="date" required className={inputClass} />
              </Labeled>
              <Labeled id="h-name" label="Nama hari libur">
                <input id="h-name" name="name" required placeholder="Contoh: Hari Kemerdekaan" className={inputClass} />
              </Labeled>
            </ActionForm>
          </Modal>
        }
      />

      {rows.length === 0 ? (
        <EmptyState>
          {all.length === 0
            ? "Belum ada hari libur. SLA hanya melewati Sabtu dan Minggu."
            : "Tidak ada hari libur pada tahun ini."}
        </EmptyState>
      ) : (
        <>
          <ul className="space-y-2.5 md:hidden">
            {rows.map((h) => (
              <li key={h.date} className="rounded-card border border-line bg-surface p-3.5">
                <p className="font-medium">{h.name}</p>
                <p className="mt-0.5 text-sm text-muted">
                  {dayName(h.date)}, {formatDate(h.date)}
                </p>
                <div className="mt-3 flex justify-end">
                  <DeleteForm h={h} />
                </div>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-hidden rounded-card border border-line bg-surface md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-canvas text-muted">
                <tr>
                  <SortHeader label="Tanggal" link={links.tanggal} />
                  <th scope="col" className="px-4 py-2.5 font-medium">
                    Hari
                  </th>
                  <SortHeader label="Nama hari libur" link={links.nama} />
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((h) => (
                  <tr key={h.date}>
                    <td className="whitespace-nowrap px-4 py-3">{formatDate(h.date)}</td>
                    <td className="px-4 py-3 text-muted">{dayName(h.date)}</td>
                    <td className="px-4 py-3 font-medium">{h.name}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end">
                        <DeleteForm h={h} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
