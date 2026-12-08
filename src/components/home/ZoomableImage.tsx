"use client";

import { useEffect, useRef, useState } from "react";
import { Maximize2, Minus, Plus } from "lucide-react";

const MIN = 1;
const MAX = 5;

/** Gambar yang bisa diperbesar (tombol, klik dua kali, cubit, Ctrl + scroll) dan digeser. */
export default function ZoomableImage({ src, alt }: { src: string; alt: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const scaleRef = useRef(1);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchDist = useRef<number | null>(null);

  scaleRef.current = scale;

  function clampPos(p: { x: number; y: number }, s: number) {
    const el = box.current;
    if (!el) return p;
    const maxX = ((s - 1) * el.clientWidth) / 2;
    const maxY = ((s - 1) * el.clientHeight) / 2;
    return { x: Math.min(maxX, Math.max(-maxX, p.x)), y: Math.min(maxY, Math.max(-maxY, p.y)) };
  }

  function zoomTo(next: number) {
    const s = Math.min(MAX, Math.max(MIN, next));
    setScale(s);
    setPos((p) => clampPos(p, s));
  }

  function reset() {
    setScale(1);
    setPos({ x: 0, y: 0 });
  }

  // Ctrl + scroll (juga cubit di trackpad) memperbesar. Scroll biasa tetap menggulir halaman.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    function onWheel(e: WheelEvent) {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      const s = Math.min(MAX, Math.max(MIN, scaleRef.current * (e.deltaY < 0 ? 1.15 : 1 / 1.15)));
      setScale(s);
      setPos((p) => clampPos(p, s));
    }
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinchDist.current = Math.hypot(a.x - b.x, a.y - b.y);
    }
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size === 2 && pinchDist.current) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      zoomTo(scale * (dist / pinchDist.current));
      pinchDist.current = dist;
      return;
    }
    if (scale > 1) {
      setPos((p) => clampPos({ x: p.x + (e.clientX - prev.x), y: p.y + (e.clientY - prev.y) }, scale));
    }
  }

  function onPointerEnd(e: React.PointerEvent<HTMLDivElement>) {
    pointers.current.delete(e.pointerId);
    pinchDist.current = null;
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const step = 40;
    if (e.key === "+" || e.key === "=") zoomTo(scale * 1.3);
    else if (e.key === "-") zoomTo(scale / 1.3);
    else if (e.key === "0") reset();
    else if (scale > 1 && e.key.startsWith("Arrow")) {
      e.preventDefault();
      const dx = e.key === "ArrowLeft" ? step : e.key === "ArrowRight" ? -step : 0;
      const dy = e.key === "ArrowUp" ? step : e.key === "ArrowDown" ? -step : 0;
      setPos((p) => clampPos({ x: p.x + dx, y: p.y + dy }, scale));
    }
  }

  const btn =
    "grid size-9 place-items-center rounded-lg bg-surface text-ink shadow-md ring-1 ring-line hover:bg-primary-tint disabled:opacity-40";

  return (
    <div>
      <div
        ref={box}
        tabIndex={0}
        role="group"
        aria-label={`${alt}. Gunakan tombol plus dan minus untuk memperbesar, panah untuk menggeser.`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onDoubleClick={() => (scale > 1 ? reset() : zoomTo(2.5))}
        onKeyDown={onKeyDown}
        className={`relative h-72 w-full select-none md:h-[26rem] overflow-hidden bg-primary-tint ${
          scale > 1 ? "cursor-grab touch-none active:cursor-grabbing" : "touch-pan-y"
        }`}
      >
        <img
          src={src}
          alt={alt}
          draggable={false}
          className="size-full object-contain will-change-transform"
          style={{ transform: `translate(${pos.x}px, ${pos.y}px) scale(${scale})` }}
        />

        <div
          className="absolute bottom-3 right-3 flex flex-col gap-2"
          onPointerDown={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
        >
          <button type="button" className={btn} onClick={() => zoomTo(scale * 1.5)} disabled={scale >= MAX} aria-label="Perbesar peta">
            <Plus className="size-4" aria-hidden="true" />
          </button>
          <button type="button" className={btn} onClick={() => zoomTo(scale / 1.5)} disabled={scale <= MIN} aria-label="Perkecil peta">
            <Minus className="size-4" aria-hidden="true" />
          </button>
          <button type="button" className={btn} onClick={reset} disabled={scale === 1} aria-label="Kembalikan ukuran peta">
            <Maximize2 className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
      <p className="border-t border-line bg-surface px-4 py-2 text-xs text-muted">
        Perbesar dengan tombol, klik dua kali, atau cubit. Geser untuk menggerakkan peta.
      </p>
    </div>
  );
}
