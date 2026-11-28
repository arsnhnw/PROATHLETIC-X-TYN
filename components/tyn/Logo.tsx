/** Official TYN wordmark (vector, from the brand logo file). */
export function TynLogo({ className, title = "TYN" }: { className?: string; title?: string }) {
  return (
    <svg className={className} viewBox="57 202 728 191" fill="currentColor" role="img" aria-label={title}>
      <path d="M138.15 392.59V254.69h-81v-52.32h239.86v52.32h-85.47v137.9zm243.7 0v-69.61L281.56 202.37h81.1l52.36 61.88 50.99-61.88h71.55l-.04 12.16-90.65 108.71v69.35zm149.92 0V202.37h76.43l111.72 112.82V202.37h64.68v190.22h-75.98L596.71 279.55v113.04z" />
    </svg>
  );
}
