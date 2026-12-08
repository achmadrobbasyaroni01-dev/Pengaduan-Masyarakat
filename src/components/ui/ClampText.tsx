"use client";

import { useState } from "react";

/** Teks panjang dipotong 3 baris, bisa dibuka dengan "Selengkapnya". */
export default function ClampText({ text, limit = 160, className = "" }: { text: string; limit?: number; className?: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > limit;
  return (
    <div className={className}>
      <p className={`whitespace-pre-line ${long && !open ? "line-clamp-3" : ""}`}>{text}</p>
      {long && (
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="mt-1 text-xs font-medium text-primary-hover hover:underline"
        >
          {open ? "Tutup" : "Selengkapnya"}
        </button>
      )}
    </div>
  );
}
