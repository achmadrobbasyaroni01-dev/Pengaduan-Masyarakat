import { Plus } from "lucide-react";
import ActionForm from "@/components/panel/ActionForm";
import ManageToolbar from "@/components/panel/ManageToolbar";
import EmptyState from "@/components/ui/EmptyState";
import Labeled from "@/components/ui/Labeled";
import Modal from "@/components/ui/Modal";
import SortHeader from "@/components/ui/SortHeader";
import { inputClass } from "@/components/ui/fields";
import { listDivisions } from "@/lib/data/management";
import { buildSortLinks, parseSort, sortValue } from "@/lib/sort";
import { addDivision, deleteDivision, renameDivision } from "./actions";

const KEYS = ["nama", "petugas", "pengaduan"];
const SORT_OPTIONS = [
  { value: "nama-asc", label: "Nama: A ke Z" },
  { value: "nama-desc", label: "Nama: Z ke A" },
  { value: "petugas-desc", label: "Petugas: terbanyak" },
  { value: "pengaduan-desc", label: "Pengaduan: terbanyak" },
];

function EditForms({ d, idp }: { d: any; idp: string }) {
  return (
    <>
      <ActionForm key={d.name} action={renameDivision} submitLabel="Simpan nama" tone="neutral" closeOnDone>
        <input type="hidden" name="id" value={d.id} />
        <Labeled id={`${idp}-d-${d.id}`} label="Nama divisi">
          <input id={`${idp}-d-${d.id}`} name="name" defaultValue={d.name} required className={inputClass} />
        </Labeled>
      </ActionForm>
      <div className="border-t border-line pt-4">
        <p className="mb-3 text-sm text-muted">
          Divisi hanya bisa dihapus bila tidak dipakai petugas maupun pengaduan ({d.staff} petugas, {d.complaints} pengaduan).
        </p>
        <ActionForm
          action={deleteDivision}
          submitLabel="Hapus divisi"
          tone="danger"
          closeOnDone
          confirmMessage={`Hapus divisi "${d.name}"? Tindakan ini tidak bisa dibatalkan.`}
        >
          <input type="hidden" name="id" value={d.id} />
        </ActionForm>
      </div>
    </>
  );
}

export default async function DivisionSection({ sp }: { sp: { urut?: string } }) {
  const all = (await listDivisions()) as any[];
  const sort = parseSort(sp.urut, KEYS, { key: "nama", dir: "asc" });
  const dir = sort.dir === "asc" ? 1 : -1;

  const rows = [...all].sort((a, b) => {
    let c = 0;
    if (sort.key === "petugas") c = a.staff - b.staff;
    else if (sort.key === "pengaduan") c = a.complaints - b.complaints;
    else c = a.name.localeCompare(b.name, "id");
    return c * dir || a.name.localeCompare(b.name, "id");
  });
  const links = buildSortLinks(sort, KEYS, (urut) => `/panel/admin/pengelolaan?tab=divisi&urut=${urut}`);

  return (
    <div className="space-y-4">
      <ManageToolbar
        tab="divisi"
        sort={{ value: sortValue(sort), options: SORT_OPTIONS }}
        action={
          <Modal
            tone="primary"
            trigger={
              <>
                <Plus className="size-4" aria-hidden="true" />
                Tambah divisi
              </>
            }
            title="Tambah divisi"
          >
            <ActionForm action={addDivision} submitLabel="Tambah" closeOnDone>
              <Labeled id="new-div" label="Nama divisi">
                <input id="new-div" name="name" required placeholder="Contoh: Sarana dan Prasarana" className={inputClass} />
              </Labeled>
            </ActionForm>
          </Modal>
        }
      />

      {rows.length === 0 ? (
        <EmptyState>Belum ada divisi.</EmptyState>
      ) : (
        <>
          <ul className="space-y-2.5 md:hidden">
            {rows.map((d) => (
              <li key={d.id} className="rounded-card border border-line bg-surface p-3.5">
                <p className="font-medium">{d.name}</p>
                <p className="mt-0.5 text-sm text-muted">
                  {d.staff} petugas, {d.complaints} pengaduan
                </p>
                <div className="mt-3 flex justify-end">
                  <Modal trigger="Ubah" title={`Ubah divisi ${d.name}`}>
                    <EditForms d={d} idp="m" />
                  </Modal>
                </div>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-hidden rounded-card border border-line bg-surface md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-canvas text-muted">
                <tr>
                  <SortHeader label="Nama divisi" link={links.nama} />
                  <SortHeader label="Petugas" link={links.petugas} />
                  <SortHeader label="Pengaduan" link={links.pengaduan} />
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((d) => (
                  <tr key={d.id}>
                    <td className="px-4 py-3 font-medium">{d.name}</td>
                    <td className="px-4 py-3">{d.staff}</td>
                    <td className="px-4 py-3">{d.complaints}</td>
                    <td className="px-4 py-3 text-right">
                      <Modal trigger="Ubah" title={`Ubah divisi ${d.name}`}>
                        <EditForms d={d} idp="t" />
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
