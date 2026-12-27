import { Link } from 'react-router-dom';

export function BrandLogo({ dark = false, size = 'md' }) {
  const iconSize = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  const textSize = size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <Link to="/" className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap focus:outline-none sm:gap-2.5">
      <span
        className={`${iconSize} flex shrink-0 items-center justify-center rounded-xl ${
          dark ? 'bg-white/10 ring-1 ring-white/15' : 'bg-navy'
        }`}
      >
        <svg viewBox="0 0 40 40" className="h-6 w-6" aria-hidden="true">
          <path d="M9 10h9a6.5 6.5 0 0 1 0 13h-4v7H9V10zm5 5v3h4a1.5 1.5 0 0 0 0-3h-4z" fill="#2563EB" />
          <path d="M28 8l-7 13h5l-3 11 9-14h-5l1-10z" fill="#F97316" />
        </svg>
      </span>
      <span className={`whitespace-nowrap font-heading font-bold tracking-tight ${textSize === 'text-lg' ? 'text-base sm:text-lg' : textSize} ${dark ? 'text-white' : 'text-navy'}`}>
        Paint <span className="text-accent">&amp;</span> Power
      </span>
    </Link>
  );
}
