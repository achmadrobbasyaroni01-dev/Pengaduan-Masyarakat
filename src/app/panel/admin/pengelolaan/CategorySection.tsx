import { Plus } from "lucide-react";
import ActionForm from "@/components/panel/ActionForm";
import ManageToolbar from "@/components/panel/ManageToolbar";
import Chip from "@/components/ui/Chip";
import EmptyState from "@/components/ui/EmptyState";
import Labeled from "@/components/ui/Labeled";
import Modal from "@/components/ui/Modal";
import SortHeader from "@/components/ui/SortHeader";
import { inputClass } from "@/components/ui/fields";
import { listCategories } from "@/lib/data/management";
import { buildSortLinks, parseSort, sortValue } from "@/lib/sort";
import { addCategory, renameCategory, setCategoryActive } from "./actions";

const KEYS = ["nama", "pengaduan", "formulir"];
const SORT_OPTIONS = [
  { value: "nama-asc", label: "Nama: A ke Z" },
  { value: "nama-desc", label: "Nama: Z ke A" },
  { value: "pengaduan-desc", label: "Pengaduan: terbanyak" },
  { value: "formulir-asc", label: "Formulir: tampil dulu" },
];

function EditForms({ c, idp }: { c: any; idp: string }) {
  return (
    <>
      <ActionForm key={c.name} action={renameCategory} submitLabel="Simpan nama" tone="neutral" closeOnDone>
        <input type="hidden" name="id" value={c.id} />
        <Labeled id={`${idp}-c-${c.id}`} label="Nama kategori">
          <input id={`${idp}-c-${c.id}`} name="name" defaultValue={c.name} required className={inputClass} />
        </Labeled>
      </ActionForm>
      <div className="border-t border-line pt-4">
        <p className="mb-3 text-sm text-muted">
          {c.is_active
            ? "Kategori ini tampil di formulir pengaduan. Kategori tidak dihapus agar laporan lama tetap punya kategori."
            : "Kategori ini disembunyikan dari formulir pengaduan. Laporan lama tetap utuh."}
        </p>
        <ActionForm
          key={String(c.is_active)}
          action={setCategoryActive}
          submitLabel={c.is_active ? "Sembunyikan dari formulir" : "Tampilkan di formulir"}
          tone="neutral"
          closeOnDone
          confirmMessage={
            c.is_active ? `Sembunyikan kategori "${c.name}" dari formulir pengaduan? Laporan lama tetap utuh.` : undefined
          }
        >
          <input type="hidden" name="id" value={c.id} />
          <input type="hidden" name="active" value={c.is_active ? "0" : "1"} />
        </ActionForm>
      </div>
    </>
  );
}

export default async function CategorySection({ sp }: { sp: { status?: string; urut?: string } }) {
  const all = (await listCategories()) as any[];
  const sort = parseSort(sp.urut, KEYS, { key: "nama", dir: "asc" });
  const status = ["tampil", "disembunyikan"].includes(sp.status ?? "") ? (sp.status as string) : "semua";
  const dir = sort.dir === "asc" ? 1 : -1;
  const byName = (a: any, b: any) => a.name.localeCompare(b.name, "id");

  const rows = all
    .filter((c) => (status === "tampil" ? c.is_active : status === "disembunyikan" ? !c.is_active : true))
    .sort((a, b) => {
      let c = 0;
      if (sort.key === "pengaduan") c = a.complaints - b.complaints;
      else if (sort.key === "formulir") c = Number(b.is_active) - Number(a.is_active);
      else c = byName(a, b);
      return c * dir || byName(a, b);
    });
  const links = buildSortLinks(sort, KEYS, (urut) => `/panel/admin/pengelolaan?tab=kategori&status=${status}&urut=${urut}`);

  return (
    <div className="space-y-4">
      <ManageToolbar
        tab="kategori"
        filter={{
          name: "status",
          label: "Formulir",
          value: status,
          options: [
            { value: "semua", label: `Semua (${all.length})` },
            { value: "tampil", label: `Tampil (${all.filter((c) => c.is_active).length})` },
            { value: "disembunyikan", label: `Disembunyikan (${all.filter((c) => !c.is_active).length})` },
          ],
        }}
        sort={{ value: sortValue(sort), options: SORT_OPTIONS }}
        action={
          <Modal
            tone="primary"
            trigger={
              <>
                <Plus className="size-4" aria-hidden="true" />
                Tambah kategori
              </>
            }
            title="Tambah kategori"
            description="Kategori tidak dihapus agar laporan lama tetap punya kategori. Sembunyikan bila tak dipakai lagi."
          >
            <ActionForm action={addCategory} submitLabel="Tambah" closeOnDone>
              <Labeled id="new-cat" label="Nama kategori">
                <input id="new-cat" name="name" required placeholder="Contoh: Jalan dan infrastruktur" className={inputClass} />
              </Labeled>
            </ActionForm>
          </Modal>
        }
      />

      {rows.length === 0 ? (
        <EmptyState>{all.length === 0 ? "Belum ada kategori." : "Tidak ada kategori yang cocok."}</EmptyState>
      ) : (
        <>
          <ul className="space-y-2.5 md:hidden">
            {rows.map((c) => (
              <li key={c.id} className="rounded-card border border-line bg-surface p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium">{c.name}</p>
                  <Chip on={c.is_active}>{c.is_active ? "Tampil" : "Disembunyikan"}</Chip>
                </div>
                <p className="mt-0.5 text-sm text-muted">{c.complaints} pengaduan</p>
                <div className="mt-3 flex justify-end">
                  <Modal trigger="Ubah" title={`Ubah kategori ${c.name}`}>
                    <EditForms c={c} idp="m" />
                  </Modal>
                </div>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-hidden rounded-card border border-line bg-surface md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-canvas text-muted">
                <tr>
                  <SortHeader label="Nama kategori" link={links.nama} />
                  <SortHeader label="Pengaduan" link={links.pengaduan} />
                  <SortHeader label="Di formulir" link={links.formulir} />
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 font-medium">{c.name}</td>
                    <td className="px-4 py-3">{c.complaints}</td>
                    <td className="px-4 py-3">
                      <Chip on={c.is_active}>{c.is_active ? "Tampil" : "Disembunyikan"}</Chip>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Modal trigger="Ubah" title={`Ubah kategori ${c.name}`}>
                        <EditForms c={c} idp="t" />
                      </Modal>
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
