import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin } from "lucide-react";
import ActionForm from "@/components/panel/ActionForm";
import AdminTimeline from "@/components/panel/AdminTimeline";
import MobileActionBar from "@/components/panel/MobileActionBar";
import ClampText from "@/components/ui/ClampText";
import DueText from "@/components/ui/DueText";
import Labeled from "@/components/ui/Labeled";
import PhotoGrid from "@/components/ui/PhotoGrid";
import Stepper from "@/components/ui/Stepper";
import StatusBadge from "@/components/ui/StatusBadge";
import Tabs from "@/components/ui/Tabs";
import { inputClass } from "@/components/ui/fields";
import { requireRole } from "@/lib/auth";
import { getTask } from "@/lib/data/petugas";
import { PETUGAS_STEPS, isLate, petugasStep, type ComplaintStatus } from "@/lib/status";
import { addProgress, startTask, submitResult } from "./actions";

export const metadata = { title: "Detail Tugas" };

const card = "rounded-card border border-line bg-surface p-4";
const SEVERITY: Record<string, string> = { ringan: "Ringan", berat: "Berat" };
const fileClass = `${inputClass} file:mr-3 file:rounded-md file:border-0 file:bg-primary-tint file:px-2.5 file:py-1 file:text-xs file:font-medium`;

export default async function TugasDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("petugas");
  const { id } = await params;
  const data = await getTask(id);
  if (!data) notFound();

  const { task: t, events, evidence, work } = data;
  const status = t.status as ComplaintStatus;
  const idField = <input type="hidden" name="id" value={t.id} />;
  const step = petugasStep(status);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(t.location_text ?? "")}`;

  // Catatan perbaikan terbaru dari admin
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const revision = [...events].reverse().find((e: any) => e.action === "Validasi: perlu perbaikan");

  const startLabel = status === "perlu_perbaikan" ? "Mulai perbaikan" : "Mulai mengerjakan";
  const canStart = status === "menunggu_penugasan" || status === "perlu_perbaikan";

  const summaryTab = (
    <div className="space-y-4">
      <section className={card}>
        <h2 className="text-sm font-bold">Lokasi</h2>
        <p className="mt-1.5 whitespace-pre-line text-sm">{t.location_text}</p>
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-1.5 rounded-field border border-primary/25 bg-primary-tint px-3 py-1.5 text-xs font-semibold text-primary-hover hover:bg-primary hover:text-on-primary"
        >
          <MapPin className="size-3.5" aria-hidden="true" />
          Buka di peta
        </a>
      </section>

      <section className={card}>
        <h2 className="text-sm font-bold">Kronologi dari pelapor</h2>
        <p className="mt-1.5 whitespace-pre-line text-sm">{t.description}</p>
        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-3 text-sm">
          <div>
            <dt className="text-xs text-muted">Tingkat</dt>
            <dd className="mt-0.5">{t.severity ? SEVERITY[t.severity] : "-"}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Divisi</dt>
            <dd className="mt-0.5">{t.division_name ?? "-"}</dd>
          </div>
        </dl>
      </section>

      {evidence.length > 0 && (
        <section className={card}>
          <h2 className="mb-3 text-sm font-bold">Foto dari pelapor</h2>
          <PhotoGrid photos={evidence} label="Foto pelapor" />
        </section>
      )}

      {work.length > 0 && (
        <section className={card}>
          <h2 className="mb-3 text-sm font-bold">Foto lain dari petugas</h2>
          <PhotoGrid photos={work} label="Foto pekerjaan" />
        </section>
      )}
    </div>
  );

  const historyTab = (
    <section className={card}>
      <AdminTimeline events={events} />
    </section>
  );

  const startForm = (fullWidth: boolean) => (
    <ActionForm action={startTask} submitLabel={startLabel} fullWidth={fullWidth}>
      {idField}
    </ActionForm>
  );

  const progressForm = (
    <ActionForm action={addProgress} submitLabel="Simpan catatan" tone="neutral">
      {idField}
      <Labeled id="progress-note" label="Perkembangan pekerjaan" hint="Catatan dan foto ini bisa dilihat pelapor lewat kode tiketnya. Jangan menulis atau memotret data pribadi orang lain.">
        <textarea id="progress-note" name="note" rows={3} required className={inputClass} />
      </Labeled>
      <Labeled id="progress-photos" label="Foto progres (opsional)" hint="Maksimal 5 foto, masing-masing 3 MB.">
        <input id="progress-photos" name="photos" type="file" accept="image/jpeg,image/png,image/webp" multiple className={fileClass} />
      </Labeled>
    </ActionForm>
  );

  const resultForm = (
    <ActionForm
      action={submitResult}
      submitLabel="Kirim hasil"
      confirmMessage="Kirim hasil pekerjaan untuk diperiksa admin? Setelah dikirim, status menjadi Menunggu Validasi."
    >
      {idField}
      <Labeled id="result-summary" label="Ringkasan hasil pekerjaan">
        <textarea id="result-summary" name="summary" rows={3} required className={inputClass} />
      </Labeled>
      <Labeled id="result-photos" label="Foto hasil (disarankan)" hint="Maksimal 5 foto, masing-masing 3 MB. Admin memilih foto mana yang tampil di publik.">
        <input id="result-photos" name="photos" type="file" accept="image/jpeg,image/png,image/webp" multiple className={fileClass} />
      </Labeled>
    </ActionForm>
  );

  return (
    <div className="space-y-4">
      <Link href="/panel/petugas/tugas" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-hover hover:underline">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Tugas saya
      </Link>

      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="font-mono text-sm text-muted">{t.public_ref}</span>
          <StatusBadge status={status} late={isLate({ status, due_date: t.due_date })} />
        </div>
        <h1 className="text-xl font-extrabold tracking-tight md:text-2xl">{t.title}</h1>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
          <span>{t.category_name}</span>
          {t.due_date && status !== "selesai" && (
            <>
              <span aria-hidden="true">·</span>
              <DueText date={t.due_date} />
            </>
          )}
        </p>
      </header>

      <div className={card}>
        <Stepper steps={PETUGAS_STEPS} current={step.index} tone={step.tone} />
      </div>

      {status === "perlu_perbaikan" && revision?.note && (
        <div className="rounded-card border border-status-fix/30 bg-status-fix/10 px-4 py-3 text-sm">
          <p className="font-semibold">Catatan perbaikan dari admin</p>
          <ClampText text={revision.note} className="mt-1" />
        </div>
      )}

      {t.admin_instruction && (
        <div className="rounded-card bg-primary-tint px-4 py-3 text-sm">
          <p className="font-semibold">Instruksi dari admin</p>
          <ClampText text={t.admin_instruction} className="mt-1" />
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_21rem] lg:items-start">
        <aside id="aksi" className="lg:col-start-2 lg:row-start-1">
          {canStart && (
            <section className="hidden rounded-card border border-primary/25 bg-surface p-4 shadow-sm md:block">
              <p className="text-xs font-semibold text-primary-hover">Langkah berikutnya</p>
              <h2 className="mt-0.5 text-base font-bold">{status === "perlu_perbaikan" ? "Perbaiki pekerjaan" : "Tugas baru untukmu"}</h2>
              <p className="mb-3 mt-1 text-sm text-muted">
                {status === "perlu_perbaikan"
                  ? "Baca catatan perbaikan dari admin, lalu mulai memperbaiki."
                  : "Mulai setelah kamu siap mengerjakannya."}
              </p>
              {startForm(false)}
            </section>
          )}

          {status === "sedang_dikerjakan" && (
            <section className="rounded-card border border-primary/25 bg-surface p-4 shadow-sm">
              <p className="text-xs font-semibold text-primary-hover">Langkah berikutnya</p>
              <h2 className="mb-3 mt-0.5 text-base font-bold">Catat progres atau kirim hasil</h2>
              <Tabs
                label="Aksi tugas"
                variant="pill"
                tabs={[
                  { key: "progres", label: "Catatan progres", content: progressForm },
                  { key: "hasil", label: "Kirim hasil", content: resultForm },
                ]}
              />
            </section>
          )}

          {status === "menunggu_validasi" && (
            <section className={card}>
              <h2 className="text-base font-bold">Menunggu validasi</h2>
              <p className="mt-1 text-sm text-muted">Hasilmu sedang diperiksa admin. Statusnya akan berubah di sini.</p>
            </section>
          )}

          {status === "selesai" && (
            <section className={card}>
              <h2 className="text-base font-bold">Tugas selesai</h2>
              <p className="mt-1 text-sm text-muted">Tugas ini sudah disetujui admin.</p>
            </section>
          )}
        </aside>

        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <Tabs
            label="Bagian detail tugas"
            tabs={[
              { key: "ringkasan", label: "Ringkasan", content: summaryTab },
              { key: "riwayat", label: "Riwayat", count: events.length, content: historyTab },
            ]}
          />
        </div>
      </div>

      {/* Tombol aksi menempel di bawah (HP) */}
      {canStart && <MobileActionBar>{startForm(true)}</MobileActionBar>}
      {status === "sedang_dikerjakan" && (
        <MobileActionBar>
          <a
            href="#aksi"
            className="flex w-full items-center justify-center rounded-field bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary-hover"
          >
            Catat progres atau kirim hasil
          </a>
        </MobileActionBar>
      )}
    </div>
  );
}
