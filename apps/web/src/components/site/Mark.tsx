/** A scope reticle: a ring, four ticks and a centre point. The product's one graphic mark. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <circle cx="12" cy="12" r="7.6" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12 1.6v4.4M12 18v4.4M1.6 12H6M18 12h4.4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="12" cy="12" r="1.7" fill="currentColor" />
    </svg>
  );
}
