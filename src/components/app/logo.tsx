/** Viewfinder corners around a fixed point: the identity that stays put. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path d="M8.5 3H5a2 2 0 0 0-2 2v3.5M15.5 3H19a2 2 0 0 1 2 2v3.5M8.5 21H5a2 2 0 0 1-2-2v-3.5M15.5 21H19a2 2 0 0 0 2-2v-3.5"
        stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <circle cx="12" cy="12" r="3.5" className="fill-identity" />
    </svg>
  );
}
