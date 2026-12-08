import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export type SignedPhoto = { path: string; url: string };

/** Tautan bertanda tangan untuk foto di bucket privat. Bucket tidak pernah dibuka untuk umum. */
export async function signPaths(paths: string[], ttlSeconds = 600): Promise<SignedPhoto[]> {
  const unique = [...new Set(paths.filter(Boolean))];
  if (unique.length === 0) return [];
  const { data } = await createAdminClient().storage.from("bukti-pengaduan").createSignedUrls(unique, ttlSeconds);
  return (data ?? []).flatMap((x) =>
    x.signedUrl ? [{ path: x.path ?? "", url: x.signedUrl }] : [],
  );
}

/** Menempelkan foto bertanda tangan ke tiap aktivitas (dari kolom photo_paths). */
export async function withPhotos<T extends { photo_paths?: string[] | null }>(
  events: T[],
  ttlSeconds = 600,
): Promise<(T & { photos: SignedPhoto[] })[]> {
  const signed = await signPaths(
    events.flatMap((e) => e.photo_paths ?? []),
    ttlSeconds,
  );
  const byPath = new Map(signed.map((s) => [s.path, s]));
  return events.map((e) => ({
    ...e,
    photos: (e.photo_paths ?? []).map((p) => byPath.get(p)).filter((x): x is SignedPhoto => !!x),
  }));
}
