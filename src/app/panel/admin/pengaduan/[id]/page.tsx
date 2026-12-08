import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Phone } from "lucide-react";
import ActionForm from "@/components/panel/ActionForm";
import AdminTimeline from "@/components/panel/AdminTimeline";
import AssignForm from "@/components/panel/AssignForm";
import PublicPhotoPicker from "@/components/panel/PublicPhotoPicker";
import ClampText from "@/components/ui/ClampText";
import Disclosure from "@/components/ui/Disclosure";
import DueText from "@/components/ui/DueText";
import Labeled from "@/components/ui/Labeled";
import PhotoGrid from "@/components/ui/PhotoGrid";
import Stepper from "@/components/ui/Stepper";
import StatusBadge from "@/components/ui/StatusBadge";
import Tabs from "@/components/ui/Tabs";
import { inputClass } from "@/components/ui/fields";
import { requireRole } from "@/lib/auth";
import { getAdminComplaint, getAssignmentOptions } from "@/lib/data/admin-detail";
import { categoryName, formatDate, formatDateShort, formatDateTime } from "@/lib/format";
import { addBusinessDays, todayWib } from "@/lib/sla";
import { ADMIN_STEPS, DUE_STATUSES, VERIFY_STATUSES, adminStep, isLate, type ComplaintStatus } from "@/lib/status";
import {
  acceptComplaint,
  addInternalNote,
  approveResult,
  assignComplaint,
  changeDueDate,
  holdComplaint,
  rejectComplaint,
  requestRevision,
  resumeComplaint,
  setSeverity,
  setVisibility,
  startVerification,
} from "./actions";

export const metadata = { title: "Detail Pengaduan" };

const card = "rounded-card border border-line bg-surface p-4";
const SEVERITY_LABEL: Record<string, string> = { ringan: "Ringan", berat: "Berat" };

function KV({ label, children, wide = false }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? "col-span-2" : ""}>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-line text-sm">{children}</dd>
    </div>
  );
}

type Next = {
  title: string;
  hint?: string;
  primary?: React.ReactNode;
  more?: { title: string; body: React.ReactNode; open?: boolean }[];
};

export default async function AdminComplaintDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("admin");
  const { id } = await params;
  const data = await getAdminComplaint(id);
  if (!data) notFound();

  const { complaint: c, events, photos, workPhotos, candidates } = data;
  const status = c.status as ComplaintStatus;
  const late = isLate({ status, due_date: c.due_date, sla_verification_due: c.sla_verification_due });
  const assigned = !!c.assigned_to;
  const idField = <input type="hidden" name="id" value={c.id} />;
  const step = adminStep(status);
  const showDue = !!c.due_date && DUE_STATUSES.includes(status);

  // Data tambahan hanya saat form penugasan dibutuhkan.
  const options = status === "menunggu_penugasan" ? await getAssignmentOptions() : null;
  const defaultDue = options ? todayWib(addBusinessDays(new Date(), 14, options.holidays)) : "";

  const dueBody = showDue ? (
    <ActionForm
      action={changeDueDate}
      submitLabel="Simpan tenggat"
      tone="neutral"
      confirmMessage="Ubah tenggat pengaduan ini? Nilai sebelum dan sesudah dicatat di riwayat."
    >
      {idField}
      <Labeled id="new-due" label="Tenggat baru" hint={`Sekarang: ${formatDate(c.due_date)}`}>
        <input id="new-due" name="due_date" type="date" required defaultValue={c.due_date} className={inputClass} />
      </Labeled>
      <Labeled id="due-reason" label="Alasan perubahan">
        <textarea id="due-reason" name="reason" rows={2} required className={inputClass} />
      </Labeled>
    </ActionForm>
  ) : null;
  const dueMore = dueBody ? [{ title: "Ubah tenggat", body: dueBody }] : [];

  // ---- Langkah berikutnya: satu aksi utama, sisanya dilipat ----
  let next: Next;
  switch (status) {
    case "menunggu_verifikasi":
      next = {
        title: "Mulai verifikasi",
        hint: "Tandai bahwa kamu mulai memeriksa laporan ini.",
        primary: (
          <ActionForm action={startVerification} submitLabel="Mulai verifikasi">
            {idField}
          </ActionForm>
        ),
      };
      break;
    case "sedang_diverifikasi":
      next = {
        title: "Periksa dan putuskan",
        hint: "Periksa kelengkapan, kategori, lokasi, kronologi, dan bukti.",
        primary: (
          <ActionForm action={acceptComplaint} submitLabel="Terima laporan">
            {idField}
          </ActionForm>
        ),
        more: [
          {
            title: "Tolak laporan",
            body: (
              <ActionForm
                action={rejectComplaint}
                submitLabel="Tolak laporan"
                tone="danger"
                confirmMessage="Tolak laporan ini? Proses ditutup dan alasannya tampil di halaman pelacakan."
              >
                {idField}
                <Labeled id="reject-reason" label="Alasan penolakan" hint="Tampil di halaman publik. Jangan menulis data pribadi.">
                  <textarea id="reject-reason" name="reason" rows={3} required className={inputClass} />
                </Labeled>
              </ActionForm>
            ),
          },
        ],
      };
      break;
    case "diterima":
      next = {
        title: "Tentukan tingkat keparahan",
        hint: "Dibutuhkan sebelum laporan ditugaskan.",
        primary: (
          <ActionForm action={setSeverity} submitLabel="Simpan tingkat">
            {idField}
            <Labeled id="severity" label="Tingkat keparahan">
              <select id="severity" name="severity" defaultValue="" required className={inputClass}>
                <option value="" disabled>
                  Pilih tingkat
                </option>
                <option value="ringan">Ringan: maksimal 14 hari kerja sejak penugasan</option>
                <option value="berat">Berat: tenggat khusus</option>
              </select>
            </Labeled>
            <Labeled id="severity-reason" label="Alasan" hint="Wajib untuk masalah berat.">
              <textarea id="severity-reason" name="reason" rows={2} className={inputClass} />
            </Labeled>
          </ActionForm>
        ),
      };
      break;
    case "menunggu_penugasan": {
      const assignForm = options && (
        <AssignForm
          action={assignComplaint}
          id={c.id}
          divisions={options.divisions}
          petugas={options.petugas}
          today={todayWib()}
          defaultDue={defaultDue}
          maxDue={c.severity === "ringan" ? defaultDue : null}
          defaults={{
            division: c.assigned_division_id ?? "",
            petugas: c.assigned_to ?? "",
            due: c.due_date ?? "",
            instruction: c.admin_instruction ?? "",
          }}
          isReassign={assigned}
        />
      );
      next = {
        title: assigned ? "Menunggu petugas mulai" : "Tugaskan ke petugas",
        hint: assigned
          ? `Sudah ditugaskan kepada ${c.petugas?.full_name ?? "petugas"}. Kamu masih bisa mengganti penugasan.`
          : "Pilih divisi, petugas, dan tenggat.",
        primary: assigned ? undefined : assignForm,
        more: [
          ...(assigned ? [{ title: "Ganti penugasan", body: assignForm }] : []),
          {
            title: "Tahan untuk musyawarah atau anggaran",
            body: (
              <ActionForm
                action={holdComplaint}
                submitLabel="Tahan laporan"
                tone="neutral"
                confirmMessage="Tahan laporan ini? SLA dijeda sampai kamu melanjutkannya."
              >
                {idField}
                <Labeled id="hold-kind" label="Tahapan">
                  <select id="hold-kind" name="kind" defaultValue="" required className={inputClass}>
                    <option value="" disabled>
                      Pilih tahapan
                    </option>
                    <option value="musyawarah">Menunggu musyawarah</option>
                    <option value="anggaran">Menunggu anggaran</option>
                  </select>
                </Labeled>
                <Labeled id="hold-reason" label="Alasan penundaan">
                  <textarea id="hold-reason" name="reason" rows={2} required className={inputClass} />
                </Labeled>
              </ActionForm>
            ),
          },
          ...dueMore,
        ],
      };
      break;
    }
    case "menunggu_musyawarah":
    case "menunggu_anggaran":
      next = {
        title: "Lanjutkan laporan",
        hint: "SLA sedang dijeda. Lanjutkan setelah hambatan selesai, lalu laporan kembali ke antrean penugasan.",
        primary: (
          <ActionForm action={resumeComplaint} submitLabel="Hambatan selesai, lanjutkan">
            {idField}
            <Labeled id="resume-note" label="Catatan (opsional)">
              <textarea id="resume-note" name="note" rows={2} className={inputClass} />
            </Labeled>
          </ActionForm>
        ),
      };
      break;
    case "sedang_dikerjakan":
      next = { title: "Petugas sedang mengerjakan", hint: "Pantau progresnya di tab Riwayat.", more: dueMore };
      break;
    case "perlu_perbaikan":
      next = { title: "Menunggu perbaikan", hint: "Petugas sedang memperbaiki dan akan mengirim ulang hasilnya.", more: dueMore };
      break;
    case "menunggu_validasi":
      next = {
        title: "Periksa hasil pekerjaan",
        hint: "Lihat foto dan riwayat, lalu setujui atau minta perbaikan.",
        primary: (
          <ActionForm
            action={approveResult}
            submitLabel="Setujui dan selesaikan"
            confirmMessage="Selesaikan pengaduan ini? Status menjadi Selesai dan tidak bisa diubah lagi."
          >
            {idField}
            <Labeled id="approve-summary" label="Ringkasan penyelesaian" hint="Tampil di halaman publik. Jangan menulis data pribadi.">
              <textarea id="approve-summary" name="summary" rows={3} required className={inputClass} />
            </Labeled>
            <PublicPhotoPicker candidates={candidates} />
          </ActionForm>
        ),
        more: [
          {
            title: "Minta perbaikan",
            body: (
              <ActionForm action={requestRevision} submitLabel="Kembalikan ke petugas" tone="neutral">
                {idField}
                <Labeled id="revision-note" label="Yang perlu diperbaiki" hint="Hanya terlihat oleh admin dan petugas.">
                  <textarea id="revision-note" name="note" rows={3} required className={inputClass} />
                </Labeled>
              </ActionForm>
            ),
          },
          ...dueMore,
        ],
      };
      break;
    default:
      next = { title: "Proses ditutup", hint: "Tidak ada tindakan status yang tersedia." };
  }

  const internalNotes = events.filter((e) => e.action === "Catatan internal").reverse();

  const summaryTab = (
    <div className="space-y-4">
      <section className={card}>
        <h2 className="text-sm font-bold">Kronologi</h2>
        <p className="mt-1.5 whitespace-pre-line text-sm">{c.description}</p>
        <h3 className="mt-4 text-xs text-muted">Lokasi kejadian</h3>
        <p className="mt-0.5 whitespace-pre-line text-sm">{c.location_text}</p>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className={card}>
          <h2 className="text-sm font-bold">Pelapor</h2>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
            <KV label="Nama" wide>
              {c.reporter_name}
            </KV>
            <KV label="Telepon" wide>
              <a
                href={`tel:${c.reporter_phone}`}
                className="inline-flex items-center gap-1.5 font-medium text-primary-hover hover:underline"
              >
                <Phone className="size-3.5" aria-hidden="true" />
                {c.reporter_phone}
              </a>
            </KV>
            <KV label="Alamat" wide>
              {c.reporter_address}
            </KV>
          </dl>
        </section>

        <section className={card}>
          <h2 className="text-sm font-bold">Penanganan</h2>
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
            {VERIFY_STATUSES.includes(status) && c.sla_verification_due && (
              <KV label="Target verifikasi" wide>
                {formatDateTime(c.sla_verification_due)}
              </KV>
            )}
            <KV label="Tingkat">{c.severity ? SEVERITY_LABEL[c.severity] : "Belum ditentukan"}</KV>
            <KV label="Tenggat">{c.due_date ? formatDateShort(c.due_date) : "Belum ditetapkan"}</KV>
            <KV label="Petugas" wide>
              {c.petugas?.full_name ? `${c.petugas.full_name}${c.division?.name ? `, ${c.division.name}` : ""}` : "Belum ditugaskan"}
            </KV>
            {c.severity_reason && (
              <KV label="Alasan tingkat" wide>
                {c.severity_reason}
              </KV>
            )}
            {c.admin_instruction && (
              <KV label="Instruksi" wide>
                {c.admin_instruction}
              </KV>
            )}
            {c.sla_paused_at && (
              <KV label="SLA dijeda" wide>{`Sejak ${formatDateShort(c.sla_paused_at)}. ${c.sla_pause_reason ?? ""}`}</KV>
            )}
            {c.resolved_at && (
              <KV label="Selesai pada" wide>
                {formatDateTime(c.resolved_at)}
              </KV>
            )}
          </dl>
        </section>
      </div>

      <section className={card}>
        <h2 className="text-sm font-bold">Foto bukti</h2>
        {photos.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Pelapor tidak melampirkan foto.</p>
        ) : (
          <>
            <div className="mt-3">
              <PhotoGrid photos={photos} label="Foto bukti" />
            </div>
            <p className="mt-2 text-xs text-muted">Tautan foto berlaku 10 menit. Muat ulang halaman bila sudah kedaluwarsa.</p>
          </>
        )}
      </section>

      {workPhotos.length > 0 && (
        <section className={card}>
          <h2 className="text-sm font-bold">Foto petugas yang belum terkait aktivitas</h2>
          <div className="mt-3">
            <PhotoGrid photos={workPhotos} label="Foto pekerjaan" />
          </div>
        </section>
      )}
    </div>
  );

  const historyTab = (
    <section className={card}>
      <AdminTimeline events={events} />
    </section>
  );

  const notesTab = (
    <div className="space-y-4">
      <section className={card}>
        <h2 className="mb-3 text-sm font-bold">Tambah catatan internal</h2>
        <ActionForm action={addInternalNote} submitLabel="Simpan catatan" tone="neutral">
          {idField}
          <label htmlFor="internal-note" className="sr-only">
            Catatan internal
          </label>
          <textarea id="internal-note" name="note" rows={3} required className={inputClass} placeholder="Hanya terlihat oleh admin." />
        </ActionForm>
        {internalNotes.length > 0 && (
          <ul className="mt-4 divide-y divide-line border-t border-line">
            {internalNotes.map((n) => (
              <li key={n.id} className="py-3">
                <ClampText text={n.note ?? ""} className="text-sm" />
                <p className="mt-1 text-xs text-muted">
                  {n.actor_label} · {formatDateTime(n.created_at)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={card}>
        <h2 className="text-sm font-bold">Tampil di daftar publik</h2>
        <p className="mb-3 mt-1 text-sm text-muted">
          Sembunyikan bila judul memuat data pribadi. Pelapor tetap bisa melacak dengan kode tiketnya.
        </p>
        <ActionForm
          action={setVisibility}
          submitLabel={c.is_public ? "Sembunyikan dari daftar" : "Tampilkan di daftar"}
          tone="neutral"
        >
          {idField}
          <input type="hidden" name="visibility" value={c.is_public ? "hide" : "show"} />
        </ActionForm>
      </section>
    </div>
  );

  return (
    <div className="space-y-4">
      <Link href="/panel/admin/pengaduan" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-hover hover:underline">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Daftar pengaduan
      </Link>

      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="font-mono text-sm text-muted">{c.public_ref}</span>
          <StatusBadge status={status} late={late} />
        </div>
        <h1 className="text-xl font-extrabold tracking-tight md:text-2xl">{c.title}</h1>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
          <span>{categoryName(c.category)}</span>
          <span aria-hidden="true">·</span>
          <span>Masuk {formatDateShort(c.created_at)}</span>
          {showDue && (
            <>
              <span aria-hidden="true">·</span>
              <DueText date={c.due_date} />
            </>
          )}
          {!c.is_public && (
            <span className="rounded-full border border-line px-2 py-0.5 text-xs">Disembunyikan dari daftar publik</span>
          )}
        </p>
      </header>

      {step ? (
        <div className={card}>
          <Stepper steps={ADMIN_STEPS} current={step.index} tone={step.tone} />
        </div>
      ) : (
        <p className="rounded-card border border-status-rejected/30 bg-status-rejected/10 px-4 py-3 text-sm">
          Laporan ini ditolak. Alasannya tampil di halaman pelacakan dan tercatat di tab Riwayat.
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_21rem] lg:items-start">
        {/* Langkah berikutnya: di HP tampil di atas isi, di layar lebar di kanan */}
        <aside className="lg:col-start-2 lg:row-start-1">
          <section className="rounded-card border border-primary/25 bg-surface p-4 shadow-sm">
            <p className="text-xs font-semibold text-primary-hover">Langkah berikutnya</p>
            <h2 className="mt-0.5 text-base font-bold">{next.title}</h2>
            {next.hint && <p className="mt-1 text-sm text-muted">{next.hint}</p>}
            {next.primary && <div className="mt-3">{next.primary}</div>}
            {next.more && next.more.length > 0 && (
              <div className="mt-4 space-y-2">
                <p className="text-xs text-muted">Aksi lainnya</p>
                {next.more.map((m) => (
                  <Disclosure key={m.title} title={m.title} defaultOpen={m.open}>
                    {m.body}
                  </Disclosure>
                ))}
              </div>
            )}
          </section>
        </aside>

        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <Tabs
            label="Bagian detail pengaduan"
            tabs={[
              { key: "ringkasan", label: "Ringkasan", content: summaryTab },
              { key: "riwayat", label: "Riwayat", count: events.length, content: historyTab },
              { key: "catatan", label: "Catatan", count: internalNotes.length, content: notesTab },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
