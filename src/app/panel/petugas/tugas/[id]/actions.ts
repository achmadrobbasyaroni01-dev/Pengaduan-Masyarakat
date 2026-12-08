"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { getCurrentProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { ALLOWED_PHOTO_TYPES, MAX_PHOTO_BYTES } from "@/lib/validation";

type Db = Awaited<ReturnType<typeof createClient>>;
type Ctx = { db: Db; id: string; fd: FormData };

const MAX_FILES = 5;
const STALE = "Status tugas sudah berubah. Muat ulang halaman, lalu coba lagi.";

const done = (message: string): ActionResult => ({ ok: true, message });
const fail = (message: string): ActionResult => ({ ok: false, message });
const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

async function run(fd: FormData, handler: (c: Ctx) => Promise<ActionResult>): Promise<ActionResult> {
  try {
    const profile = await getCurrentProfile();
    if (!profile || profile.role !== "petugas") return fail("Sesi berakhir atau akses ditolak. Masuk lagi lewat /panel/login.");
    const id = String(fd.get("id") ?? "");
    if (!z.string().uuid().safeParse(id).success) return fail("ID tugas tidak valid.");

    const db = await createClient();
    const result = await handler({ db, id, fd });
    if (result.ok) {
      revalidatePath(`/panel/petugas/tugas/${id}`);
      revalidatePath("/panel/petugas/tugas");
      revalidatePath("/panel/petugas");
    }
    return result;
  } catch (e) {
    console.error("Aksi petugas gagal:", e);
    return fail("Terjadi gangguan di server. Coba lagi beberapa saat lagi.");
  }
}

/** Pesan dari fungsi database (raise exception) aman ditampilkan; error lain disamarkan. */
function rpcMessage(error: { code?: string; message: string }) {
  return error.code === "P0001" ? error.message : "Terjadi gangguan di server. Coba lagi beberapa saat lagi.";
}

function pickFiles(fd: FormData): File[] {
  return fd.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
}

function checkFiles(files: File[]): string | null {
  if (files.length > MAX_FILES) return `Maksimal ${MAX_FILES} foto sekali kirim.`;
  for (const f of files) {
    if (!ALLOWED_PHOTO_TYPES.includes(f.type)) return "Foto harus berformat JPG, PNG, atau WebP.";
    if (f.size > MAX_PHOTO_BYTES) return "Ukuran tiap foto maksimal 3 MB.";
  }
  return null;
}

async function uploadPhotos(taskId: string, files: File[]) {
  const admin = createAdminClient();
  const paths: string[] = [];
  for (const [i, file] of files.entries()) {
    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = `${taskId}/kerja/${Date.now()}-${i + 1}-${randomUUID()}.${ext}`;
    const { error } = await admin.storage
      .from("bukti-pengaduan")
      .upload(path, Buffer.from(await file.arrayBuffer()), { contentType: file.type });
    if (error) console.error("Unggah foto kerja gagal:", error.message);
    else paths.push(path);
  }
  return paths;
}

async function removePhotos(paths: string[]) {
  if (paths.length === 0) return;
  try {
    await createAdminClient().storage.from("bukti-pengaduan").remove(paths);
  } catch {
    // pembersihan terbaik-usaha
  }
}

/** Pastikan tugas milik petugas ini dan statusnya sesuai (membaca lewat view, jadi sudah dibatasi). */
async function ownTaskStatus(c: Ctx) {
  const { data } = await c.db.from("petugas_tasks").select("status").eq("id", c.id).maybeSingle();
  return (data?.status as string | undefined) ?? null;
}

export async function startTask(fd: FormData) {
  return run(fd, async (c) => {
    const { error } = await c.db.rpc("petugas_start_task", { p_id: c.id });
    if (error) return fail(rpcMessage(error));
    return done("Status menjadi Sedang Dikerjakan.");
  });
}

export async function addProgress(fd: FormData) {
  return run(fd, async (c) => {
    const note = text(c.fd, "note");
    if (note.length < 5) return fail("Catatan progres minimal 5 karakter.");
    const files = pickFiles(c.fd);
    const fileError = checkFiles(files);
    if (fileError) return fail(fileError);
    if ((await ownTaskStatus(c)) !== "sedang_dikerjakan") return fail(STALE);

    const paths = await uploadPhotos(c.id, files);
    if (files.length > 0 && paths.length === 0) return fail("Foto gagal diunggah. Coba lagi.");

    const { error } = await c.db.rpc("petugas_add_progress", { p_id: c.id, p_note: note, p_paths: paths });
    if (error) {
      await removePhotos(paths);
      return fail(rpcMessage(error));
    }
    return done("Catatan progres disimpan.");
  });
}

export async function submitResult(fd: FormData) {
  return run(fd, async (c) => {
    const summary = text(c.fd, "summary");
    if (summary.length < 10) return fail("Ringkasan hasil minimal 10 karakter.");
    const files = pickFiles(c.fd);
    const fileError = checkFiles(files);
    if (fileError) return fail(fileError);
    if ((await ownTaskStatus(c)) !== "sedang_dikerjakan") return fail(STALE);

    const paths = await uploadPhotos(c.id, files);
    if (files.length > 0 && paths.length === 0) return fail("Foto gagal diunggah. Coba lagi.");

    const { error } = await c.db.rpc("petugas_submit", { p_id: c.id, p_summary: summary, p_paths: paths });
    if (error) {
      await removePhotos(paths);
      return fail(rpcMessage(error));
    }
    return done("Hasil dikirim. Menunggu validasi admin.");
  });
}
