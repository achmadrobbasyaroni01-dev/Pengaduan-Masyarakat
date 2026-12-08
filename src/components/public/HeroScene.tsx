/** Ilustrasi lanskap desa. Warna mengikuti token tema, jadi ikut berubah saat tema diganti. */
export default function HeroScene({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 480 340"
      className={className}
      role="img"
      aria-label="Ilustrasi lanskap desa dengan perbukitan dan rumah-rumah"
    >
      <circle cx="372" cy="78" r="34" className="fill-accent" />
      <path d="M0 210 C70 150 130 160 200 195 C270 230 340 150 480 190 V340 H0 Z" className="fill-primary/15" />
      <path d="M0 250 C80 205 160 215 240 245 C320 275 400 215 480 240 V340 H0 Z" className="fill-primary/30" />
      <path d="M0 292 C100 262 190 272 280 292 C360 310 420 280 480 290 V340 H0 Z" className="fill-primary/55" />

      <g>
        <rect x="96" y="226" width="48" height="34" className="fill-surface" />
        <path d="M90 228 L120 204 L150 228 Z" className="fill-primary" />
        <rect x="114" y="240" width="12" height="20" className="fill-primary/40" />
      </g>
      <g>
        <rect x="196" y="244" width="38" height="28" className="fill-surface" />
        <path d="M190 246 L215 226 L240 246 Z" className="fill-primary" />
        <rect x="209" y="256" width="10" height="16" className="fill-primary/40" />
      </g>
      <g>
        <rect x="316" y="236" width="54" height="38" className="fill-surface" />
        <path d="M309 238 L343 211 L377 238 Z" className="fill-primary" />
        <rect x="337" y="250" width="12" height="24" className="fill-primary/40" />
      </g>
    </svg>
  );
}
