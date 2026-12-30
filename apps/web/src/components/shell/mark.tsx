/** A selected square: the frame every tool puts around your work. */
export const Mark = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden>
    <path d="M9 9h14v14H9z" fill="none" stroke="var(--qr)" strokeWidth="2" />
    <path fill="var(--pdf)" d="M5 5h8v8H5z" />
    <path fill="var(--image)" d="M19 5h8v8h-8z" />
    <path fill="var(--svg)" d="M5 19h8v8H5z" />
    <path fill="var(--links)" d="M19 19h8v8h-8z" />
  </svg>
);
