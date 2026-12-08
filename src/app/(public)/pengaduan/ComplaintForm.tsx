"use client";

import { useActionState } from "react";
import { CheckCircle2, Lock } from "lucide-react";
import CopyButton from "@/components/ui/CopyButton";
import StatusBadge from "@/components/ui/StatusBadge";
import { submitComplaint, type FormState } from "./actions";

type Category = { id: string; name: string };

const initial: FormState = { status: "idle" };

const inputClass =
  "w-full rounded-field border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 aria-[invalid=true]:border-status-rejected";

const card = "rounded-card border border-line bg-surface p-5";

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-status-rejected">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="text-xs text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

export default function ComplaintForm({ categories }: { categories: Category[] }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(submitComplaint, initial);

  if (state.status === "success") {
    return (
      <section aria-live="polite" className={`${card} mx-auto max-w-xl md:p-6`}>
        <div className="flex items-center gap-2">
          <CheckCircle2 className="size-5 text-status-done" aria-hidden="true" />
          <h2 className="text-lg font-bold">Pengaduan terkirim</h2>
        </div>
        <p className="mt-2 text-sm text-ink/80">
          Simpan kode tiket ini. Kode inilah satu-satunya cara untuk melacak laporanmu, dan kode tidak
          dikirim ke nomor telepon.
        </p>
        <p className="mt-3 rounded-field bg-primary-tint px-4 py-2.5 font-mono text-xl font-bold tracking-wider">
          {state.ticketCode}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <CopyButton value={state.ticketCode} />
          <StatusBadge status="menunggu_verifikasi" />
        </div>
        <p className="mt-3 text-xs text-muted">
          Nomor laporan publik: {state.publicRef}. Admin desa memeriksa laporan paling lama 2 hari kerja.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <a
            href={`/lacak?kode=${encodeURIComponent(state.ticketCode)}`}
            className="inline-flex rounded-field bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary-hover"
          >
            Lacak laporan ini
          </a>
          <a
            href="/pengaduan"
            className="inline-flex rounded-field border border-line px-4 py-2.5 text-sm font-semibold hover:bg-primary-tint"
          >
            Buat pengaduan lain
          </a>
        </div>
      </section>
    );
  }

  const errors = state.status === "error" ? state.fieldErrors : {};
  const v = state.status === "error" ? state.values : {};
  const describe = (id: string) => `${id}-error ${id}-hint`;

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state.status === "error" && state.message && (
        <p
          role="alert"
          className="rounded-field border border-status-rejected/30 bg-status-rejected/10 px-4 py-2.5 text-sm font-medium"
        >
          {state.message}
        </p>
      )}

      {/* Honeypot */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="website">Jangan diisi</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr] lg:items-start">
        {/* Kiri: isi aduan */}
        <div className={card}>
          <fieldset className="space-y-3.5">
            <legend className="mb-3 text-base font-bold">Isi laporan</legend>

            <div className="grid gap-3.5 sm:grid-cols-2">
              <Field id="category_id" label="Kategori" error={errors.category_id}>
                <select
                  id="category_id"
                  name="category_id"
                  defaultValue={v.category_id ?? ""}
                  aria-invalid={!!errors.category_id}
                  aria-describedby={describe("category_id")}
                  className={inputClass}
                >
                  <option value="" disabled>
                    Pilih kategori
                  </option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id="location_text" label="Lokasi kejadian" error={errors.location_text}>
                <input
                  id="location_text"
                  name="location_text"
                  defaultValue={v.location_text ?? ""}
                  placeholder="Dusun, RT/RW, atau patokan"
                  aria-invalid={!!errors.location_text}
                  aria-describedby={describe("location_text")}
                  className={inputClass}
                />
              </Field>
            </div>

            <Field
              id="title"
              label="Judul laporan"
              hint="Bisa tampil di halaman publik. Jangan menulis nama atau nomor telepon di sini."
              error={errors.title}
            >
              <input
                id="title"
                name="title"
                defaultValue={v.title ?? ""}
                maxLength={120}
                placeholder="Contoh: Jalan berlubang di depan balai dusun"
                aria-invalid={!!errors.title}
                aria-describedby={describe("title")}
                className={inputClass}
              />
            </Field>

            <Field id="description" label="Ceritakan kejadiannya" error={errors.description}>
              <textarea
                id="description"
                name="description"
                rows={5}
                defaultValue={v.description ?? ""}
                maxLength={3000}
                aria-invalid={!!errors.description}
                aria-describedby={describe("description")}
                className={inputClass}
              />
            </Field>

            <Field
              id="photos"
              label="Foto bukti (opsional)"
              hint="Maksimal 3 foto, masing-masing 3 MB (JPG, PNG, atau WebP)."
              error={errors.photos}
            >
              <input
                id="photos"
                name="photos"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                aria-invalid={!!errors.photos}
                aria-describedby={describe("photos")}
                className={`${inputClass} file:mr-3 file:rounded-md file:border-0 file:bg-primary-tint file:px-2.5 file:py-1 file:text-xs file:font-medium`}
              />
            </Field>
          </fieldset>
        </div>

        {/* Kanan: identitas pelapor */}
        <div className="space-y-4">
          <div className={card}>
            <fieldset className="space-y-3.5">
              <legend className="mb-3 text-base font-bold">Data pelapor</legend>
              <Field id="reporter_name" label="Nama lengkap" error={errors.reporter_name}>
                <input
                  id="reporter_name"
                  name="reporter_name"
                  defaultValue={v.reporter_name ?? ""}
                  autoComplete="name"
                  aria-invalid={!!errors.reporter_name}
                  aria-describedby={describe("reporter_name")}
                  className={inputClass}
                />
              </Field>
              <Field id="reporter_phone" label="Nomor telepon" error={errors.reporter_phone}>
                <input
                  id="reporter_phone"
                  name="reporter_phone"
                  type="tel"
                  inputMode="tel"
                  defaultValue={v.reporter_phone ?? ""}
                  autoComplete="tel"
                  placeholder="0812 3456 7890"
                  aria-invalid={!!errors.reporter_phone}
                  aria-describedby={describe("reporter_phone")}
                  className={inputClass}
                />
              </Field>
              <Field id="reporter_address" label="Alamat" error={errors.reporter_address}>
                <input
                  id="reporter_address"
                  name="reporter_address"
                  defaultValue={v.reporter_address ?? ""}
                  autoComplete="street-address"
                  aria-invalid={!!errors.reporter_address}
                  aria-describedby={describe("reporter_address")}
                  className={inputClass}
                />
              </Field>
            </fieldset>
          </div>

          <p className="flex gap-2.5 rounded-card bg-primary-tint px-4 py-3 text-sm text-ink/80">
            <Lock className="mt-0.5 size-4 shrink-0 text-primary-hover" aria-hidden="true" />
            <span>
              Nama, telepon, dan alamatmu hanya dilihat admin dan petugas terkait. Yang tampil di halaman publik
              hanya judul, kategori, tanggal, dan status.
            </span>
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface px-5 py-3">
        <p className="text-sm text-muted">Verifikasi paling lama 2 hari kerja. Kamu mendapat kode tiket setelah terkirim.</p>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex rounded-field bg-primary px-6 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-60"
        >
          {pending ? "Mengirim..." : "Kirim pengaduan"}
        </button>
      </div>
    </form>
  );
}
