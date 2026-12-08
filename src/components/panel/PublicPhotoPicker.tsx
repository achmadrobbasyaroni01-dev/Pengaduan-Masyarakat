type Candidate = { path: string; url: string; source: "hasil" | "progres" };

/** Pilihan foto yang boleh tampil publik saat admin menyetujui hasil. Foto kiriman hasil tercentang lebih dulu. */
export default function PublicPhotoPicker({ candidates }: { candidates: Candidate[] }) {
  if (candidates.length === 0) {
    return <p className="text-sm text-muted">Petugas tidak mengunggah foto, jadi tidak ada foto hasil yang tampil di publik.</p>;
  }
  return (
    <fieldset>
      <legend className="text-sm font-medium">Foto yang tampil di publik</legend>
      <p className="mt-0.5 text-xs text-muted">
        Centang foto yang boleh dilihat semua orang. Pastikan tidak ada wajah, plat nomor, atau data pribadi. Pelapor tetap
        bisa melihat semua foto lewat kode tiketnya.
      </p>
      <ul className="mt-2 grid grid-cols-3 gap-2">
        {candidates.map((c) => (
          <li key={c.path}>
            <label className="block cursor-pointer">
              <span className="relative block">
                <img src={c.url} alt="Foto dari petugas" loading="lazy" className="aspect-square w-full rounded-field border border-line object-cover" />
                <input
                  type="checkbox"
                  name="public_photos"
                  value={c.path}
                  defaultChecked={c.source === "hasil"}
                  className="absolute left-1.5 top-1.5 size-5 accent-primary"
                />
              </span>
              <span className="mt-1 block text-xs text-muted">{c.source === "hasil" ? "Foto hasil" : "Foto progres"}</span>
            </label>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}
