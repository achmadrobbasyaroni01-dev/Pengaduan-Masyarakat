import Link from "next/link";
import { notFound } from "next/navigation";
import PhotoGrid from "@/components/ui/PhotoGrid";
import StatusBadge from "@/components/ui/StatusBadge";
import Timeline from "@/components/ui/Timeline";
import { categoryName, formatDate } from "@/lib/format";
import { getPublicComplaint } from "@/lib/data/public";
import { isLate, type ComplaintStatus } from "@/lib/status";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ ref: string }> };

export async function generateMetadata({ params }: Props) {
  const { ref } = await params;
  return { title: `Laporan ${ref}` };
}

export default async function LaporanDetail({ params }: Props) {
  const { ref } = await params;
  const c = await getPublicComplaint(ref);
  if (!c) notFound();

  const status = c.status as ComplaintStatus;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:py-10">
      <Link href="/laporan" className="text-sm font-medium text-primary-hover hover:underline">
        Kembali ke daftar laporan
      </Link>

      <p className="mt-6 font-mono text-sm text-muted">{c.public_ref}</p>
      <h1 className="mt-1 text-2xl font-extrabold tracking-tight md:text-3xl">{c.title}</h1>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
        <StatusBadge status={status} late={isLate({ status, due_date: c.due_date })} />
        <span>{categoryName(c.category)}</span>
        <span>Dilaporkan {formatDate(c.created_at)}</span>
      </div>

      {c.public_note && (
        <section className="mt-8 rounded-card border border-line bg-surface p-5">
          <h2 className="font-semibold">
            {status === "ditolak" ? "Alasan penolakan" : "Keterangan dari pemerintah desa"}
          </h2>
          <p className="mt-2 whitespace-pre-line text-ink/80">{c.public_note}</p>
        </section>
      )}

      {status === "selesai" && c.photos.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-bold">Foto hasil pekerjaan</h2>
          <PhotoGrid photos={c.photos} label="Foto hasil pekerjaan" />
        </section>
      )}

      <section className="mt-10">
        <h2 className="mb-4 text-lg font-bold">Riwayat</h2>
        <Timeline events={c.events} />
      </section>

      {status !== "ditolak" && (
        <p className="mt-10 rounded-card border border-line bg-primary-tint/50 p-4 text-sm text-ink/80">
          Kamu pelapornya?{" "}
          <Link href="/lacak" className="font-medium text-primary-hover hover:underline">
            Lacak dengan kode tiket
          </Link>{" "}
          untuk melihat proses pengerjaan lengkap, termasuk catatan dan foto dari petugas.
        </p>
      )}
    </div>
  );
}
