import s from "@/styles/proathletic/logo.module.css";

/** PROATHLETIC wordmark: speed-slash + condensed italic lettering. */
export function PaLogo({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <span className={`${s.logo} ${className ?? ""}`} aria-label="PROATHLETIC" role="img">
      <span className={s.slash} aria-hidden><i /><i /></span>
      <span className={s.word} aria-hidden>{compact ? "PA" : <>PRO<b>ATHLETIC</b></>}</span>
    </span>
  );
}
