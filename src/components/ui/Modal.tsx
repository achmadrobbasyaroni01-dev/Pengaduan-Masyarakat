"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

const TRIGGER = {
  primary: "bg-primary text-on-primary hover:bg-primary-hover",
  neutral: "border border-line bg-surface hover:bg-primary-tint",
} as const;

/**
 * Tombol yang membuka pop-up (elemen dialog bawaan browser: Esc menutup, fokus terkunci di dalam).
 * Form di dalamnya (ActionForm dengan closeOnDone) menutup pop-up saat berhasil.
 * Isi pop-up dibuat ulang tiap ditutup, jadi pesan dan isian lama tidak terbawa.
 */
export default function Modal({
  trigger,
  title,
  description,
  tone = "neutral",
  children,
}: {
  trigger: React.ReactNode;
  title: string;
  description?: string;
  tone?: keyof typeof TRIGGER;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [round, setRound] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const close = () => el.close();
    el.addEventListener("action-done", close);
    return () => el.removeEventListener("action-done", close);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        className={`inline-flex items-center gap-1.5 rounded-field px-3 py-1.5 text-sm font-semibold ${TRIGGER[tone]}`}
      >
        {trigger}
      </button>
      <dialog
        ref={ref}
        aria-label={title}
        onClose={() => setRound((r) => r + 1)}
        onClick={(e) => {
          // Klik di area gelap (di luar kotak) menutup pop-up.
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        className="m-auto w-[min(34rem,calc(100vw-2rem))] max-h-[calc(100dvh-2rem)] overflow-hidden rounded-card border border-line bg-surface p-0 text-ink shadow-xl backdrop:bg-ink/40"
      >
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-3.5">
          <div>
            <h2 className="text-base font-bold">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
          </div>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label="Tutup"
            className="-mr-1.5 rounded-field p-1.5 text-muted hover:bg-primary-tint hover:text-ink"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
        <div className="max-h-[calc(100dvh-9rem)] space-y-6 overflow-y-auto px-5 py-4">
          <Fragment key={round}>{children}</Fragment>
        </div>
      </dialog>
    </>
  );
}
