/** Mengubah error Supabase/fetch menjadi teks terbaca (objek error biasanya tampil sebagai {} di konsol). */
export function describeError(e: unknown): string {
  if (!e) return "tidak diketahui";
  if (typeof e === "object") {
    const o = e as Record<string, unknown>;
    const parts = ["message", "code", "details", "hint"]
      .map((k) => (o[k] ? `${k}=${String(o[k])}` : null))
      .filter(Boolean) as string[];
    const cause = (e as { cause?: unknown }).cause as { message?: unknown; code?: unknown } | undefined;
    if (cause) parts.push(`cause=${String(cause.message ?? cause.code ?? cause)}`);
    if (parts.length > 0) return parts.join(" | ");
  }
  return String(e);
}
