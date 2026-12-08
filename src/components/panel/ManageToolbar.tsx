import AutoSubmitSelect from "@/components/ui/AutoSubmitSelect";
import { inputClass } from "@/components/ui/fields";

type Option = { value: string; label: string };

/**
 * Bilah di atas tabel Pengelolaan: pencarian, filter, dropdown urutan (HP), dan tombol aksi (mis. Tambah).
 * Semua isian dikirim lewat GET, jadi bisa dibagikan sebagai tautan.
 */
export default function ManageToolbar({
  tab,
  q,
  search,
  filter,
  sort,
  action,
}: {
  tab: string;
  /** Nilai pencarian saat ini */
  q?: string;
  /** Tampilkan kolom cari bila diisi (teks placeholder) */
  search?: string;
  filter?: { name: string; label: string; value: string; options: Option[] };
  sort: { value: string; options: Option[] };
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-stretch gap-2">
      <form method="get" className="flex min-w-0 flex-1 flex-wrap items-stretch gap-2">
        <input type="hidden" name="tab" value={tab} />
        {search && (
          <div className="flex min-w-0 basis-full gap-2 md:basis-auto md:flex-1">
            <label htmlFor="mq" className="sr-only">
              Cari
            </label>
            <input
              key={q ?? ""}
              id="mq"
              name="q"
              defaultValue={q ?? ""}
              placeholder={search}
              className={`${inputClass} min-w-0 flex-1 md:max-w-sm`}
            />
            <button
              type="submit"
              className="rounded-field bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover"
            >
              Cari
            </button>
          </div>
        )}
        {filter && (
          <AutoSubmitSelect
            name={filter.name}
            label={filter.label}
            value={filter.value}
            options={filter.options}
            className="flex-1 md:w-56 md:flex-none"
          />
        )}
        {/* Di layar lebar urutan lewat header kolom; dropdown ini tersembunyi tetapi tetap terkirim agar urutan tidak hilang. */}
        <AutoSubmitSelect name="urut" label="Urutkan" value={sort.value} options={sort.options} className="flex-1 md:hidden" />
      </form>
      {action && <div className="flex items-center">{action}</div>}
    </div>
  );
}
