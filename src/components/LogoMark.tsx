/** The same two-triangle mark as the favicon in index.html. */
export function LogoMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="16" className="fill-slate-900" />
      <path d="M32 10 L48 38 L16 38 Z" fill="none" stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
      <path d="M32 54 L16 26 L48 26 Z" fill="none" className="stroke-brand-400" strokeWidth="4" strokeLinejoin="round" />
    </svg>
  );
}
