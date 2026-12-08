"use server";

import { randomUUID } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { addBusinessDays } from "@/lib/sla";
import {
  ALLOWED_PHOTO_TYPES,
  COMPLAINT_FIELDS,
  MAX_PHOTOS,
  MAX_PHOTO_BYTES,
  complaintSchema,
} from "@/lib/validation";

export type FormState =
  | { status: "idle" }
  | { status: "error"; message?: string; fieldErrors: Record<string, string>; values: Record<string, string> }
  | { status: "success"; ticketCode: string; publicRef: string };

const MAX_PER_HOUR_PER_PHONE = 5;
const VERIFICATION_SLA_DAYS = 2;

export async function submitComplaint(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = Object.fromEntries(
    COMPLAINT_FIELDS.map((f) => [f, String(formData.get(f) ?? "")]),
  ) as Record<string, string>;

  // Honeypot: kolom tersembunyi yang tidak diisi manusia.
  if (String(formData.get("website") ?? "") !== "") {
    return { status: "error", message: "Pengaduan tidak dapat dikirim. Coba lagi.", fieldErrors: {}, values };
  }

  const fieldErrors: Record<string, string> = {};
  const parsed = complaintSchema.safeParse(values);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0]);
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
  }

  const files = formData.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length > MAX_PHOTOS) {
    fieldErrors.photos = `Maksimal ${MAX_PHOTOS} foto. Pilih ulang fotonya.`;
  } else {
    for (const f of files) {
      if (!ALLOWED_PHOTO_TYPES.includes(f.type)) {
        fieldErrors.photos = "Foto harus berformat JPG, PNG, atau WebP. Pilih ulang fotonya.";
        break;
      }
      if (f.size > MAX_PHOTO_BYTES) {
        fieldErrors.photos = "Ukuran tiap foto maksimal 3 MB. Pilih ulang fotonya.";
        break;
      }
    }
  }

  if (!parsed.success || Object.keys(fieldErrors).length > 0) {
    return {
      status: "error",
      message: "Periksa kembali isian yang ditandai.",
      fieldErrors,
      values,
    };
  }

  const data = parsed.data;

  try {
    const db = createAdminClient();

    // Batasi spam: maksimal 5 laporan per nomor telepon per jam.
    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { count } = await db
      .from("complaints")
      .select("id", { count: "exact", head: true })
      .eq("reporter_phone", data.reporter_phone)
      .gte("created_at", since);
    if ((count ?? 0) >= MAX_PER_HOUR_PER_PHONE) {
      return {
        status: "error",
        message: "Terlalu banyak laporan dari nomor ini dalam 1 jam terakhir. Coba lagi nanti.",
        fieldErrors: {},
        values,
      };
    }

    // Tenggat verifikasi: 2 hari kerja (melewati akhir pekan dan hari libur).
    const { data: holidayRows } = await db.from("holidays").select("date");
    const holidays = new Set<string>((holidayRows ?? []).map((h: { date: unknown }) => String(h.date)));
    const slaDue = addBusinessDays(new Date(), VERIFICATION_SLA_DAYS, holidays);

    const { data: row, error } = await db
      .from("complaints")
      .insert({ ...data, sla_verification_due: slaDue.toISOString() })
      .select("id, ticket_code, public_ref")
      .single();
    if (error || !row) throw error ?? new Error("Insert pengaduan gagal");

    // Unggah foto ke bucket privat.
    const paths: string[] = [];
    for (const [i, file] of files.entries()) {
      const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = `${row.id}/${i + 1}-${randomUUID()}.${ext}`;
      const { error: upErr } = await db.storage
        .from("bukti-pengaduan")
        .upload(path, Buffer.from(await file.arrayBuffer()), { contentType: file.type });
      if (upErr) console.error("Unggah foto gagal:", upErr.message);
      else paths.push(path);
    }
    if (paths.length > 0) {
      await db.from("complaints").update({ evidence_paths: paths }).eq("id", row.id);
    }

    await db.from("complaint_events").insert({
      complaint_id: row.id,
      actor_label: "Sistem",
      action: "Pengaduan diterima",
      to_status: "menunggu_verifikasi",
      is_public: true,
    });

    return { status: "success", ticketCode: row.ticket_code, publicRef: row.public_ref };
  } catch (e) {
    console.error("submitComplaint gagal:", e);
    return {
      status: "error",
      message: "Laporan belum terkirim karena ada gangguan di server. Coba lagi beberapa saat lagi.",
      fieldErrors: {},
      values,
    };
  }
}
