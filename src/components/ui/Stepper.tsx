import type { StepTone } from "@/lib/status";

const ACTIVE: Record<StepTone, string> = {
  normal: "bg-primary",
  paused: "bg-status-paused",
  fix: "bg-status-fix",
};

/**
 * Penunjuk tahapan. Di layar kecil: teks "Tahap n dari total" + batang segmen.
 * Di layar lebar: batang segmen dengan nama tiap tahap.
 * current sama dengan jumlah tahap berarti semua tahap selesai.
 */
export default function Stepper({
  steps,
  current,
  tone = "normal",
}: {
  steps: readonly string[];
  current: number;
  tone?: StepTone;
}) {
  const done = current >= steps.length;
  const label = steps[Math.min(current, steps.length - 1)];
  return (
    <div>
      <p className="mb-2 text-sm sm:hidden">
        {done ? (
          <span className="font-semibold">Semua tahap selesai</span>
        ) : (
          <>
            <span className="text-muted">
              Tahap {current + 1} dari {steps.length}:{" "}
            </span>
            <span className="font-semibold">{label}</span>
          </>
        )}
      </p>
      <ol className="flex gap-1.5">
        {steps.map((s, i) => {
          const state = i < current ? "done" : i === current ? "now" : "next";
          return (
            <li key={s} className="min-w-0 flex-1" aria-current={state === "now" ? "step" : undefined}>
              <span
                className={`block h-1.5 rounded-full ${
                  state === "done" ? "bg-primary" : state === "now" ? ACTIVE[tone] : "bg-line"
                }`}
              />
              <span
                className={`mt-1.5 hidden truncate text-xs sm:block ${
                  state === "now" ? "font-semibold text-ink" : "text-muted"
                }`}
              >
                {s}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
