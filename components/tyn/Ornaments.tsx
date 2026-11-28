/**
 * TYN ornament system — modern line interpretations of Kazakh ою-өрнек.
 *
 * • Қошқар мүйіз (qoshqar müiz, "ram's horn") — the most widespread Kazakh motif;
 *   symbolises prosperity, strength and abundance. Used for dividers and marks.
 * • Шаңырақ (shaňyraq) — the crown ring of the yurt; home, family and continuity.
 *   Used for the brand-story section and as a seal.
 * • Тұмарша (tumarsha) — the triangular amulet; protection. Used for borders.
 *
 * All motifs draw with currentColor so the colour comes from the brand CSS.
 */
import { useId } from "react";

type P = { className?: string; title?: string };

/** Single ram's-horn motif (upright). */
export function QoshqarMuiz({ className, title }: P) {
  return (
    <svg className={className} viewBox="0 0 120 64" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <path d="M60 62V30" />
      <path d="M60 32C60 12 78 3 93 7c14 4 18 21 8 28-8 6-19 0-15-9 2-5 8-5 10-2" />
      <path d="M60 32C60 12 42 3 27 7 13 11 9 28 19 35c8 6 19 0 15-9-2-5-8-5-10-2" />
      <path d="M48 62c0-8 5-12 12-12s12 4 12 12" />
    </svg>
  );
}

/** Repeating ram's-horn border — alternating upright / inverted, as on felt syrmaq. */
export function OrnamentBand({ className, height = 28 }: { className?: string; height?: number }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg className={className} width="100%" height={height} aria-hidden preserveAspectRatio="none">
      <defs>
        <pattern id={`ob${id}`} width={height * 2.6} height={height} patternUnits="userSpaceOnUse">
          <g fill="none" stroke="currentColor" strokeWidth={Math.max(1.2, height / 18)} strokeLinecap="round" transform={`scale(${height / 64})`}>
            <path d="M0 32h8M158 32h8" />
            <path d="M42 60V34c0-14 10-24 22-24s20 8 18 18c-1 8-10 11-15 6-4-4-2-10 3-10" />
            <path d="M42 34c0-14-10-24-22-24S0 18 2 28" />
            <path d="M124 4v26c0 14 10 24 22 24s20-8 18-18c-1-8-10-11-15-6-4 4-2 10 3 10" />
            <path d="M124 30c0 14-10 24-22 24s-20-8-18-18c1-8 10-11 15-6 4 4 2 10-3 10" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height={height} fill={`url(#ob${id})`} />
    </svg>
  );
}

/** Section divider: line — ram's horn — line. */
export function OrnamentDivider({ className, label }: { className?: string; label?: string }) {
  return (
    <div className={className} role="separator" aria-label={label}>
      <span />
      <QoshqarMuiz />
      {label && <em>{label}</em>}
      {label && <QoshqarMuiz />}
      <span />
    </div>
  );
}

/** Shaňyraq — yurt crown seal: ring, crossed küldreush bars and radiating uyk poles. */
export function Shanyraq({ className, title }: P) {
  const rays = Array.from({ length: 32 }, (_, i) => i * (360 / 32));
  return (
    <svg className={className} viewBox="0 0 200 200" fill="none" stroke="currentColor" strokeLinecap="round" role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      {rays.map((a) => (
        <line key={a} x1="100" y1="34" x2="100" y2="4" strokeWidth="2.5" transform={`rotate(${a} 100 100)`} />
      ))}
      <circle cx="100" cy="100" r="62" strokeWidth="7" />
      <clipPath id="shq-clip"><circle cx="100" cy="100" r="58" /></clipPath>
      <g clipPath="url(#shq-clip)" strokeWidth="3">
        <path d="M72 30v140M80 30v140M120 30v140M128 30v140" />
        <path d="M30 72h140M30 80h140M30 120h140M30 128h140" />
      </g>
      <circle cx="100" cy="100" r="9" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Tumarsha (amulet) triangle chain — thin border strip. */
export function TumarBorder({ className }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg className={className} width="100%" height="12" aria-hidden preserveAspectRatio="none">
      <defs>
        <pattern id={`tb${id}`} width="24" height="12" patternUnits="userSpaceOnUse">
          <path d="M0 12L6 2l6 10M12 0l6 10 6-10" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="6" cy="8" r="1.2" fill="currentColor" />
        </pattern>
      </defs>
      <rect width="100%" height="12" fill={`url(#tb${id})`} />
    </svg>
  );
}

/** Corner flourish for framed images (place four, rotated by CSS). */
export function CornerHorn({ className }: P) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden>
      <path d="M2 62V2h60" />
      <path d="M10 54V22c0-7 5-12 12-12h32" strokeWidth="1.5" />
      <path d="M18 18c6 0 10 4 10 10 0 5-4 8-8 7-3-1-4-5-1-7" />
    </svg>
  );
}

/** Small Kazakh-style star used as list bullet / sparkle. */
export function Juldyz({ className }: P) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden>
      <path d="M12 0l2.6 8.2L24 12l-9.4 3.8L12 24l-2.6-8.2L0 12l9.4-3.8z" fill="currentColor" />
    </svg>
  );
}
