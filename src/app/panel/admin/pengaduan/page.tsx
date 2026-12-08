import Link from "next/link";
import AdminComplaintTable from "@/components/panel/AdminComplaintTable";
import AutoSubmitSelect from "@/components/ui/AutoSubmitSelect";
import { inputClass } from "@/components/ui/fields";
import { ADMIN_PAGE_SIZE, ADMIN_SORT_KEYS, getAdminTabCounts, listAdminComplaints } from "@/lib/data/panel";
import { buildSortLinks, parseSort, sortValue } from "@/lib/sort";
import { ADMIN_TABS } from "@/lib/status";

export const metadata = { title: "Daftar Pengaduan" };

const DEFAULT_SORT = { key: "masuk", dir: "desc" } as const;

// Dipakai di HP (tabel berubah jadi kartu, tidak ada header untuk diklik).
const SORT_OPTIONS = [
  { value: "masuk-desc", label: "Masuk: terbaru" },
  { value: "masuk-asc", label: "Masuk: terlama" },
  { value: "status-asc", label: "Status: awal ke akhir" },
  { value: "status-desc", label: "Status: akhir ke awal" },
  { value: "nomor-asc", label: "Nomor: kecil ke besar" },
  { value: "nomor-desc", label: "Nomor: besar ke kecil" },
  { value: "pelapor-asc", label: "Pelapor: A ke Z" },
  { value: "pelapor-desc", label: "Pelapor: Z ke A" },
  { value: "pengaduan-asc", label: "Pengaduan: A ke Z" },
  { value: "pengaduan-desc", label: "Pengaduan: Z ke A" },
];

export default async function AdminPengaduan({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; hal?: string; q?: string; urut?: string }>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.hal) || 1);
  const sort = parseSort(sp.urut, ADMIN_SORT_KEYS, DEFAULT_SORT);
  const [{ rows, total, tab }, counts] = await Promise.all([
    listAdminComplaints(sp.tab ?? "semua", page, sp.q, sort),
    getAdminTabCounts(),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE));

  const href = (o: { urut?: string; hal?: number }) => {
    const u = new URLSearchParams({ tab: tab.key, urut: o.urut ?? sortValue(sort), hal: String(o.hal ?? 1) });
    if (sp.q) u.set("q", sp.q);
    return `/panel/admin/pengaduan?${u.toString()}`;
  };
  const sortLinks = buildSortLinks(sort, ADMIN_SORT_KEYS, (urut) => href({ urut }));

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-xl font-extrabold tracking-tight md:text-2xl">Pengaduan</h1>
        <p className="mt-0.5 text-sm text-muted">
          {total.toLocaleString("id-ID")} pengaduan{tab.key === "semua" ? "" : ` dengan status ${tab.label.toLowerCase()}`}.
        </p>
      </header>

      <form method="get" className="flex flex-wrap items-stretch gap-2">
        <div className="flex min-w-0 basis-full gap-2 md:basis-auto md:flex-1">
          <label htmlFor="q" className="sr-only">
            Cari pengaduan
          </label>
          <input
            key={sp.q ?? ""}
            id="q"
            name="q"
            defaultValue={sp.q ?? ""}
            placeholder="Cari judul, nomor, atau pelapor"
            className={`${inputClass} min-w-0 flex-1 md:max-w-sm`}
          />
          <button
            type="submit"
            className="rounded-field bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover"
          >
            Cari
          </button>
        </div>

        <AutoSubmitSelect
          name="tab"
          label="Status"
          value={tab.key}
          options={ADMIN_TABS.map((t) => ({ value: t.key, label: `${t.label} (${(counts[t.key] ?? 0).toLocaleString("id-ID")})` }))}
          className="flex-1 md:w-60 md:flex-none"
        />
        {/* Tetap ada di layar lebar (tersembunyi) supaya urutan aktif ikut terkirim saat filter diganti */}
        <AutoSubmitSelect
          name="urut"
          label="Urutkan"
          value={sortValue(sort)}
          options={SORT_OPTIONS}
          className="flex-1 md:hidden"
        />
      </form>

      <AdminComplaintTable rows={rows} empty="Tidak ada pengaduan yang cocok." sort={sortLinks} />

      {totalPages > 1 && (
        <nav aria-label="Halaman" className="flex items-center justify-between text-sm">
          {page > 1 ? (
            <Link href={href({ hal: page - 1 })} className="rounded-field border border-line px-4 py-2 font-medium hover:bg-primary-tint">
              Sebelumnya
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted">
            Halaman {page} dari {totalPages}
          </span>
          {page < totalPages ? (
            <Link href={href({ hal: page + 1 })} className="rounded-field border border-line px-4 py-2 font-medium hover:bg-primary-tint">
              Berikutnya
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
