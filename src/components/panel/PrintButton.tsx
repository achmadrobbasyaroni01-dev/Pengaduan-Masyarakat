"use client";

import { Printer } from "lucide-react";

export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 rounded-field border border-line bg-surface px-4 py-2 text-sm font-semibold hover:bg-primary-tint print:hidden"
    >
      <Printer className="size-4" aria-hidden="true" />
      Cetak
    </button>
  );
}
