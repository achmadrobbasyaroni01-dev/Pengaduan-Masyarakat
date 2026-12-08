import { Plus } from "lucide-react";
import ActionForm from "@/components/panel/ActionForm";
import ManageToolbar from "@/components/panel/ManageToolbar";
import Chip from "@/components/ui/Chip";
import EmptyState from "@/components/ui/EmptyState";
import Labeled from "@/components/ui/Labeled";
import Modal from "@/components/ui/Modal";
import SortHeader from "@/components/ui/SortHeader";
import { inputClass } from "@/components/ui/fields";
import { listDivisionOptions, listStaff } from "@/lib/data/management";
import { buildSortLinks, parseSort, sortValue } from "@/lib/sort";
import { createStaff, resetStaffPassword, setStaffActive, updateStaff } from "./actions";

const KEYS = ["nama", "email", "peran", "divisi", "tugas", "status"];
const SORT_OPTIONS = [
  { value: "nama-asc", label: "Nama: A ke Z" },
  { value: "nama-desc", label: "Nama: Z ke A" },
  { value: "divisi-asc", label: "Divisi: A ke Z" },
  { value: "tugas-desc", label: "Tugas aktif: terbanyak" },
  { value: "tugas-asc", label: "Tugas aktif: tersedikit" },
  { value: "status-asc", label: "Status: aktif dulu" },
];

type Division = { id: string; name: string };

function EditForms({ p, divisions, idp }: { p: any; divisions: Division[]; idp: string }) {
  return (
    <>
      <ActionForm key={`${p.full_name}-${p.division_id}`} action={updateStaff} submitLabel="Simpan data" tone="neutral" closeOnDone>
        <input type="hidden" name="id" value={p.id} />
        <Labeled id={`${idp}-name-${p.id}`} label="Nama lengkap">
          <input id={`${idp}-name-${p.id}`} name="full_name" defaultValue={p.full_name} required className={inputClass} />
        </Labeled>
        <Labeled id={`${idp}-div-${p.id}`} label="Divisi">
          <select id={`${idp}-div-${p.id}`} name="division_id" defaultValue={p.division_id ?? ""} className={inputClass}>
            <option value="">Tanpa divisi</option>
            {divisions.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </Labeled>
      </ActionForm>

      <ActionForm action={resetStaffPassword} submitLabel="Ganti kata sandi" tone="neutral">
        <input type="hidden" name="id" value={p.id} />
        <Labeled id={`${idp}-pw-${p.id}`} label="Kata sandi baru" hint="Minimal 8 karakter. Sampaikan ke petugas secara langsung.">
          <input id={`${idp}-pw-${p.id}`} name="password" type="password" autoComplete="new-password" minLength={8} required className={inputClass} />
        </Labeled>
      </ActionForm>

      <ActionForm
        key={String(p.is_active)}
        action={setStaffActive}
        submitLabel={p.is_active ? "Nonaktifkan akun" : "Aktifkan akun"}
        tone={p.is_active ? "danger" : "primary"}
        closeOnDone
        confirmMessage={
          p.is_active ? `Nonaktifkan akun ${p.full_name}? Petugas tidak bisa masuk lagi sampai diaktifkan.` : undefined
        }
      >
        <input type="hidden" name="id" value={p.id} />
        <input type="hidden" name="active" value={p.is_active ? "0" : "1"} />
      </ActionForm>
    </>
  );
}

export default async function StaffSection({ sp }: { sp: { q?: string; status?: string; urut?: string } }) {
  const [all, divisions] = await Promise.all([listStaff(), listDivisionOptions()]);

  const sort = parseSort(sp.urut, KEYS, { key: "nama", dir: "asc" });
  const status = ["aktif", "nonaktif"].includes(sp.status ?? "") ? (sp.status as string) : "semua";
  const q = (sp.q ?? "").trim();
  const needle = q.toLowerCase();

  const count = (f: (p: any) => boolean) => all.filter(f).length;
  const dir = sort.dir === "asc" ? 1 : -1;
  const text = (a: string, b: string) => a.localeCompare(b, "id");

  const rows = (all as any[])
    .filter((p) => (status === "aktif" ? p.is_active : status === "nonaktif" ? !p.is_active : true))
    .filter((p) => !needle || `${p.full_name} ${p.email}`.toLowerCase().includes(needle))
    .sort((a, b) => {
      let c = 0;
      if (sort.key === "email") c = text(a.email ?? "", b.email ?? "");
      else if (sort.key === "peran") c = text(a.role, b.role);
      else if (sort.key === "divisi") c = text(a.divisionName ?? "", b.divisionName ?? "");
      else if (sort.key === "tugas") c = a.activeTasks - b.activeTasks;
      else if (sort.key === "status") c = Number(b.is_active) - Number(a.is_active);
      else c = text(a.full_name, b.full_name);
      return c * dir || text(a.full_name, b.full_name);
    });

  const href = (urut: string) => {
    const u = new URLSearchParams({ tab: "petugas", status, urut });
    if (q) u.set("q", q);
    return `/panel/admin/pengelolaan?${u.toString()}`;
  };
  const links = buildSortLinks(sort, KEYS, href);

  return (
    <div className="space-y-4">
      <ManageToolbar
        tab="petugas"
        q={q}
        search="Cari nama atau email"
        filter={{
          name: "status",
          label: "Status",
          value: status,
          options: [
            { value: "semua", label: `Semua (${all.length})` },
            { value: "aktif", label: `Aktif (${count((p) => p.is_active)})` },
            { value: "nonaktif", label: `Nonaktif (${count((p) => !p.is_active)})` },
          ],
        }}
        sort={{ value: sortValue(sort), options: SORT_OPTIONS }}
        action={
          <Modal
            tone="primary"
            trigger={
              <>
                <Plus className="size-4" aria-hidden="true" />
                Tambah petugas
              </>
            }
            title="Tambah akun petugas"
          >
            <ActionForm action={createStaff} submitLabel="Buat akun" closeOnDone>
              <Labeled id="new-name" label="Nama lengkap">
                <input id="new-name" name="full_name" required className={inputClass} />
              </Labeled>
              <Labeled id="new-email" label="Email">
                <input id="new-email" name="email" type="email" autoComplete="off" required className={inputClass} />
              </Labeled>
              <Labeled id="new-password" label="Kata sandi awal" hint="Minimal 8 karakter. Petugas bisa menggantinya di menu Profil.">
                <input id="new-password" name="password" type="password" autoComplete="new-password" minLength={8} required className={inputClass} />
              </Labeled>
              <Labeled id="new-division" label="Divisi">
                <select id="new-division" name="division_id" defaultValue="" className={inputClass}>
                  <option value="">Tanpa divisi</option>
                  {divisions.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </Labeled>
            </ActionForm>
          </Modal>
        }
      />

      {rows.length === 0 ? (
        <EmptyState>{all.length === 0 ? "Belum ada akun." : "Tidak ada akun yang cocok."}</EmptyState>
      ) : (
        <>
          <ul className="space-y-2.5 md:hidden">
            {rows.map((p) => (
              <li key={p.id} className="rounded-card border border-line bg-surface p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium">{p.full_name}</p>
                    <p className="truncate text-sm text-muted">{p.email || "email tidak terbaca"}</p>
                  </div>
                  <Chip on={p.is_active}>{p.is_active ? "Aktif" : "Nonaktif"}</Chip>
                </div>
                <p className="mt-1.5 text-sm text-muted">
                  <span className="capitalize">{p.role}</span>
                  {p.divisionName ? `, ${p.divisionName}` : ""}
                  {p.role === "petugas" ? `, ${p.activeTasks} tugas aktif` : ""}
                </p>
                <div className="mt-3 flex justify-end">
                  {p.role === "petugas" ? (
                    <Modal trigger="Ubah" title={`Ubah akun ${p.full_name}`}>
                      <EditForms p={p} divisions={divisions} idp="m" />
                    </Modal>
                  ) : (
                    <span className="text-xs text-muted">Akun admin dikelola lewat database</span>
                  )}
                </div>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-hidden rounded-card border border-line bg-surface md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-canvas text-muted">
                <tr>
                  <SortHeader label="Nama" link={links.nama} />
                  <SortHeader label="Email" link={links.email} />
                  <SortHeader label="Peran" link={links.peran} />
                  <SortHeader label="Divisi" link={links.divisi} />
                  <SortHeader label="Tugas aktif" link={links.tugas} />
                  <SortHeader label="Status" link={links.status} />
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-medium">{p.full_name}</td>
                    <td className="px-4 py-3 text-muted">{p.email || "-"}</td>
                    <td className="px-4 py-3 capitalize">{p.role}</td>
                    <td className="px-4 py-3">{p.divisionName ?? "-"}</td>
                    <td className="px-4 py-3">{p.role === "petugas" ? p.activeTasks : "-"}</td>
                    <td className="px-4 py-3">
                      <Chip on={p.is_active}>{p.is_active ? "Aktif" : "Nonaktif"}</Chip>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {p.role === "petugas" ? (
                        <Modal trigger="Ubah" title={`Ubah akun ${p.full_name}`}>
                          <EditForms p={p} divisions={divisions} idp="t" />
                        </Modal>
                      ) : (
                        <span className="text-xs text-muted">Lewat database</span>
                      )}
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
