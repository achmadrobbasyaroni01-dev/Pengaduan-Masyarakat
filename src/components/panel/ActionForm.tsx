"use client";

import { useState, useTransition } from "react";
import type { ActionResult } from "@/lib/action-result";

const TONES = {
  primary: "bg-primary text-on-primary hover:bg-primary-hover",
  danger: "bg-status-rejected text-on-primary hover:brightness-90",
  neutral: "border border-line bg-surface hover:bg-primary-tint",
} as const;

/**
 * Formulir untuk aksi panel. Isian TIDAK dihapus bila aksi gagal.
 * Aksi kritis memakai konfirmasi sebelum dikirim.
 */
export default function ActionForm({
  action,
  submitLabel,
  pendingLabel = "Menyimpan...",
  confirmMessage,
  tone = "primary",
  inline = false,
  fullWidth = false,
  closeOnDone = false,
  children,
}: {
  action: (formData: FormData) => Promise<ActionResult>;
  submitLabel: string;
  pendingLabel?: string;
  confirmMessage?: string;
  tone?: keyof typeof TONES;
  /** Tata letak sebaris (untuk baris tabel): isian dan tombol sejajar. */
  inline?: boolean;
  /** Tombol selebar form (untuk bilah aksi di HP). */
  fullWidth?: boolean;
  /** Bila berhasil, kirim sinyal "action-done" agar pop-up (Modal) yang membungkus form ikut tertutup. */
  closeOnDone?: boolean;
  children?: React.ReactNode;
}) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (confirmMessage && !window.confirm(confirmMessage)) return;
    const data = new FormData(form);
    startTransition(async () => {
      const res = await action(data);
      setResult(res);
      if (res.ok) {
        form.reset();
        if (closeOnDone) form.dispatchEvent(new CustomEvent("action-done", { bubbles: true }));
      }
    });
  }

  return (
    <form onSubmit={onSubmit} className={inline ? "flex flex-wrap items-start gap-2" : "space-y-3"}>
      {children}
      {result && (
        <p
          role={result.ok ? "status" : "alert"}
          className={`rounded-field border px-3 py-2 text-sm font-medium ${inline ? "w-full" : ""} ${
            result.ok
              ? "border-status-done/30 bg-status-done/10"
              : "border-status-rejected/30 bg-status-rejected/10"
          }`}
        >
          {result.message}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className={`inline-flex rounded-field px-4 text-sm font-semibold disabled:opacity-60 ${fullWidth ? "w-full justify-center" : ""} ${inline ? "py-2" : "py-2.5"} ${TONES[tone]}`}
      >
        {pending ? pendingLabel : submitLabel}
      </button>
    </form>
  );
}
