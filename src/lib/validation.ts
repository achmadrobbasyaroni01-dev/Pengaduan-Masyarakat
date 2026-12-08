import { z } from "zod";

const phone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s.-]/g, ""))
  .refine(
    (v) => /^(\+62|62|0)8[1-9][0-9]{6,11}$/.test(v),
    "Nomor telepon tidak valid. Contoh: 0812 3456 7890",
  );

export const complaintSchema = z.object({
  reporter_name: z.string().trim().min(3, "Nama minimal 3 karakter").max(100, "Nama terlalu panjang"),
  reporter_phone: phone,
  reporter_address: z.string().trim().min(5, "Alamat minimal 5 karakter").max(300, "Alamat terlalu panjang"),
  category_id: z.string().uuid("Pilih kategori pengaduan"),
  title: z.string().trim().min(8, "Judul minimal 8 karakter").max(120, "Judul maksimal 120 karakter"),
  description: z
    .string()
    .trim()
    .min(30, "Ceritakan kejadiannya minimal 30 karakter")
    .max(3000, "Isi laporan maksimal 3.000 karakter"),
  location_text: z.string().trim().min(5, "Tulis lokasi kejadian").max(300, "Lokasi terlalu panjang"),
});

export const COMPLAINT_FIELDS = [
  "reporter_name",
  "reporter_phone",
  "reporter_address",
  "category_id",
  "title",
  "description",
  "location_text",
] as const;

export const MAX_PHOTOS = 3;
export const MAX_PHOTO_BYTES = 3 * 1024 * 1024;
export const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
