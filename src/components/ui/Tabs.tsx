"use client";

import { useId, useRef, useState } from "react";

export type TabItem = { key: string; label: string; count?: number; content: React.ReactNode };

/**
 * Tab sederhana. Semua panel tetap ada di halaman (hanya disembunyikan),
 * jadi isian form di tab lain tidak hilang saat berpindah tab.
 */
export default function Tabs({
  tabs,
  variant = "line",
  label,
}: {
  tabs: TabItem[];
  variant?: "line" | "pill";
  label: string;
}) {
  const uid = useId();
  const [active, setActive] = useState(tabs[0]?.key ?? "");
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  function onKeyDown(e: React.KeyboardEvent, i: number) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
    setActive(next.key);
    refs.current[next.key]?.focus();
  }

  const listClass =
    variant === "pill"
      ? "flex gap-1 rounded-field bg-primary-tint p-1"
      : "flex gap-1 overflow-x-auto border-b border-line";

  return (
    <div>
      <div role="tablist" aria-label={label} className={listClass}>
        {tabs.map((t, i) => {
          const on = t.key === active;
          const base =
            variant === "pill"
              ? `flex-1 rounded-md px-3 py-2 text-sm ${on ? "bg-surface font-semibold shadow-sm" : "font-medium text-muted hover:text-ink"}`
              : `-mb-px shrink-0 border-b-2 px-4 py-2.5 text-sm ${
                  on ? "border-primary font-semibold" : "border-transparent font-medium text-muted hover:text-ink"
                }`;
          return (
            <button
              key={t.key}
              ref={(el) => {
                refs.current[t.key] = el;
              }}
              type="button"
              role="tab"
              id={`${uid}-tab-${t.key}`}
              aria-selected={on}
              aria-controls={`${uid}-panel-${t.key}`}
              tabIndex={on ? 0 : -1}
              onClick={() => setActive(t.key)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={`inline-flex items-center justify-center gap-1.5 ${base}`}
            >
              {t.label}
              {typeof t.count === "number" && t.count > 0 && (
                <span className="rounded-full bg-primary-tint px-1.5 text-xs font-medium text-primary-hover">
                  {t.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {tabs.map((t) => (
        <div
          key={t.key}
          role="tabpanel"
          id={`${uid}-panel-${t.key}`}
          aria-labelledby={`${uid}-tab-${t.key}`}
          hidden={t.key !== active}
          className="pt-4"
        >
          {t.content}
        </div>
      ))}
    </div>
  );
}
