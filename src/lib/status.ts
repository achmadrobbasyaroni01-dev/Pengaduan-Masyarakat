import { todayWib } from "@/lib/sla";

export const STATUSES = [
  "menunggu_verifikasi",
  "sedang_diverifikasi",
  "ditolak",
  "diterima",
  "menunggu_penugasan",
  "menunggu_musyawarah",
  "menunggu_anggaran",
  "sedang_dikerjakan",
  "menunggu_validasi",
  "perlu_perbaikan",
  "selesai",
] as const;

export type ComplaintStatus = (typeof STATUSES)[number];

/**
 * Nama kelas ditulis lengkap (bukan disusun dari string) supaya terdeteksi Tailwind.
 * Warna asli ada di src/styles/theme.css.
 */
export const TONES = {
  queue: { box: "border-status-queue/30 bg-status-queue/10", icon: "text-status-queue" },
  review: { box: "border-status-review/30 bg-status-review/10", icon: "text-status-review" },
  paused: { box: "border-status-paused/30 bg-status-paused/10", icon: "text-status-paused" },
  progress: { box: "border-status-progress/30 bg-status-progress/10", icon: "text-status-progress" },
  validate: { box: "border-status-validate/30 bg-status-validate/10", icon: "text-status-validate" },
  fix: { box: "border-status-fix/30 bg-status-fix/10", icon: "text-status-fix" },
  done: { box: "border-status-done/30 bg-status-done/10", icon: "text-status-done" },
  rejected: { box: "border-status-rejected/30 bg-status-rejected/10", icon: "text-status-rejected" },
} as const;

export type Tone = keyof typeof TONES;

export const STATUS_META: Record<ComplaintStatus, { label: string; tone: Tone }> = {
  menunggu_verifikasi: { label: "Menunggu Verifikasi", tone: "queue" },
  sedang_diverifikasi: { label: "Sedang Diverifikasi", tone: "review" },
  ditolak: { label: "Ditolak", tone: "rejected" },
  diterima: { label: "Diterima", tone: "review" },
  menunggu_penugasan: { label: "Menunggu Penugasan", tone: "queue" },
  menunggu_musyawarah: { label: "Menunggu Musyawarah", tone: "paused" },
  menunggu_anggaran: { label: "Menunggu Anggaran", tone: "paused" },
  sedang_dikerjakan: { label: "Sedang Dikerjakan", tone: "progress" },
  menunggu_validasi: { label: "Menunggu Validasi", tone: "validate" },
  perlu_perbaikan: { label: "Perlu Perbaikan", tone: "fix" },
  selesai: { label: "Selesai", tone: "done" },
};

export const VERIFY_STATUSES: ComplaintStatus[] = ["menunggu_verifikasi", "sedang_diverifikasi"];
export const ASSIGN_STATUSES: ComplaintStatus[] = [
  "diterima",
  "menunggu_penugasan",
  "menunggu_musyawarah",
  "menunggu_anggaran",
];
export const WORK_STATUSES: ComplaintStatus[] = [
  "sedang_dikerjakan",
  "perlu_perbaikan",
  "menunggu_validasi",
];

/** Tab daftar pengaduan di panel admin. */
export const ADMIN_TABS: { key: string; label: string; statuses: ComplaintStatus[] | null }[] = [
  { key: "semua", label: "Semua", statuses: null },
  { key: "verifikasi", label: "Verifikasi", statuses: VERIFY_STATUSES },
  { key: "penugasan", label: "Penugasan", statuses: ASSIGN_STATUSES },
  { key: "proses", label: "Proses", statuses: ["sedang_dikerjakan", "perlu_perbaikan"] },
  { key: "validasi", label: "Validasi", statuses: ["menunggu_validasi"] },
  { key: "selesai", label: "Selesai", statuses: ["selesai"] },
  { key: "ditolak", label: "Ditolak", statuses: ["ditolak"] },
];

/** Status yang tenggat penyelesaiannya berjalan (termasuk tugas yang sudah ditugaskan tapi belum dimulai). */
export const DUE_STATUSES: ComplaintStatus[] = [...WORK_STATUSES, "menunggu_penugasan"];

type LateInput = {
  status: ComplaintStatus;
  due_date?: string | null;
  sla_verification_due?: string | null;
};

/** "Terlambat" adalah penanda turunan dari tenggat, bukan status. SLA yang dijeda tidak pernah terlambat. */
export function isLate(c: LateInput, now: Date = new Date()): boolean {
  if (VERIFY_STATUSES.includes(c.status) && c.sla_verification_due) {
    return new Date(c.sla_verification_due) < now;
  }
  if (DUE_STATUSES.includes(c.status) && c.due_date) {
    return todayWib(now) > c.due_date;
  }
  return false;
}

/** Tab "Tugas Saya" di panel petugas. */
export const PETUGAS_TABS: { key: string; label: string; statuses: ComplaintStatus[] }[] = [
  {
    key: "semua",
    label: "Semua tugas",
    statuses: ["menunggu_penugasan", "sedang_dikerjakan", "perlu_perbaikan", "menunggu_validasi"],
  },
  { key: "baru", label: "Tugas baru", statuses: ["menunggu_penugasan"] },
  { key: "proses", label: "Sedang dikerjakan", statuses: ["sedang_dikerjakan"] },
  { key: "perbaikan", label: "Perlu perbaikan", statuses: ["perlu_perbaikan"] },
  { key: "validasi", label: "Menunggu validasi", statuses: ["menunggu_validasi"] },
];

/** Semua status yang masih berjalan (belum selesai atau ditolak). */
export const ACTIVE_STATUSES: ComplaintStatus[] = STATUSES.filter((s) => s !== "selesai" && s !== "ditolak");

export type StepTone = "normal" | "paused" | "fix";

/** Tahapan yang tampil di penunjuk tahapan halaman detail admin. */
export const ADMIN_STEPS = ["Verifikasi", "Diterima", "Penugasan", "Dikerjakan", "Validasi", "Selesai"] as const;

/** Posisi status pada tahapan admin. null = tidak ada tahapan (ditolak). index sama dengan jumlah tahap berarti semua selesai. */
export function adminStep(s: ComplaintStatus): { index: number; tone: StepTone } | null {
  switch (s) {
    case "menunggu_verifikasi":
    case "sedang_diverifikasi":
      return { index: 0, tone: "normal" };
    case "ditolak":
      return null;
    case "diterima":
      return { index: 1, tone: "normal" };
    case "menunggu_penugasan":
      return { index: 2, tone: "normal" };
    case "menunggu_musyawarah":
    case "menunggu_anggaran":
      return { index: 2, tone: "paused" };
    case "sedang_dikerjakan":
      return { index: 3, tone: "normal" };
    case "perlu_perbaikan":
      return { index: 3, tone: "fix" };
    case "menunggu_validasi":
      return { index: 4, tone: "normal" };
    case "selesai":
      return { index: ADMIN_STEPS.length, tone: "normal" };
  }
}

/** Tahapan versi petugas (lebih singkat). */
export const PETUGAS_STEPS = ["Baru", "Dikerjakan", "Validasi", "Selesai"] as const;

export function petugasStep(s: ComplaintStatus): { index: number; tone: StepTone } {
  switch (s) {
    case "sedang_dikerjakan":
      return { index: 1, tone: "normal" };
    case "perlu_perbaikan":
      return { index: 1, tone: "fix" };
    case "menunggu_validasi":
      return { index: 2, tone: "normal" };
    case "selesai":
      return { index: PETUGAS_STEPS.length, tone: "normal" };
    default:
      return { index: 0, tone: "normal" };
  }
}

/** Urutan status menurut alur kerja (diajukan sampai selesai; ditolak paling akhir). Sama dengan fungsi status_rank di database. */
export const STATUS_FLOW: ComplaintStatus[] = [
  "menunggu_verifikasi",
  "sedang_diverifikasi",
  "diterima",
  "menunggu_penugasan",
  "menunggu_musyawarah",
  "menunggu_anggaran",
  "sedang_dikerjakan",
  "perlu_perbaikan",
  "menunggu_validasi",
  "selesai",
  "ditolak",
];

export const statusRank = (s: ComplaintStatus) => STATUS_FLOW.indexOf(s) + 1;
