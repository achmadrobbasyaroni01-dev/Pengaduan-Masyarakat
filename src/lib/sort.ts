export type SortDir = "asc" | "desc";
export type SortState = { key: string; dir: SortDir };
export type SortLink = { href: string; dir: SortDir | null };
export type SortLinks = Record<string, SortLink>;

/** Baca parameter ?urut=kolom-asc atau ?urut=kolom-desc. Nilai tak dikenal kembali ke bawaan. */
export function parseSort(raw: string | undefined, allowed: readonly string[], fallback: SortState): SortState {
  const [key, dir] = (raw ?? "").split("-");
  if (allowed.includes(key) && (dir === "asc" || dir === "desc")) return { key, dir };
  return fallback;
}

export const sortValue = (s: SortState) => `${s.key}-${s.dir}`;

/** Klik pertama pada kolom = naik; klik berikutnya bergantian turun dan naik. */
export function nextDir(current: SortState, key: string): SortDir {
  return current.key === key && current.dir === "asc" ? "desc" : "asc";
}

/** Tautan header untuk tiap kolom. build menerima nilai urut baru dan mengembalikan URL. */
export function buildSortLinks(current: SortState, keys: readonly string[], build: (urut: string) => string): SortLinks {
  const links: SortLinks = {};
  for (const key of keys) {
    links[key] = {
      href: build(sortValue({ key, dir: nextDir(current, key) })),
      dir: current.key === key ? current.dir : null,
    };
  }
  return links;
}
