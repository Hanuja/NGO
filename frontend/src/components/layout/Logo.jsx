import { Link } from 'react-router-dom';
import { BRAND_NAME, BRAND_TAGLINE } from '../../constants';

/** MY PEOPLE brand mark: the official logo (public/logo.png) with the name and tagline. */
export default function Logo({ light = false, className = '' }) {
  return (
    <Link to="/" className={`flex shrink-0 items-center gap-3 ${className}`} aria-label={`${BRAND_NAME} home`}>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white shadow-sm ring-1 ring-black/5 sm:h-12 sm:w-12">
        <img src="/logo.png" alt={`${BRAND_NAME} logo`} width="48" height="48" className="h-full w-full object-contain" />
      </span>
      <span className="leading-none">
        <span className={`block whitespace-nowrap font-serif text-lg font-bold tracking-wide lg:text-sm ${light ? 'text-white' : 'text-navy'}`}>{BRAND_NAME}</span>
        <span className={`mt-1 hidden whitespace-nowrap text-xs font-semibold uppercase tracking-[0.14em] sm:block lg:text-[10px] lg:tracking-[0.1em] ${light ? 'text-white/70' : 'text-muted'}`}>{BRAND_TAGLINE}</span>
      </span>
    </Link>
  );
}
