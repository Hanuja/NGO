import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary: 'bg-navy text-white hover:bg-navy-700 shadow-soft',
  gold: 'bg-care-gold text-ink hover:brightness-95 shadow-soft',
  secondary: 'bg-sky text-navy hover:bg-navy-100',
  outline: 'border border-navy/20 text-navy hover:border-navy hover:bg-sky',
  white: 'bg-white text-navy hover:bg-sky shadow-soft',
  ghostLight: 'border border-white/30 text-white hover:bg-white/10',
  danger: 'bg-care-red text-white hover:brightness-95',
};

const SIZES = {
  sm: 'px-4 py-2.5 text-sm',
  md: 'px-6 py-3.5 text-base',
  lg: 'px-7 py-4 text-base',
};

/** Renders a <Link>, <a> or <button> depending on the props given. */
export default function Button({ to, href, variant = 'primary', size = 'md', loading = false, icon: Icon, iconRight: IconRight, className = '', children, ...rest }) {
  const cls = `inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition duration-200 disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${SIZES[size]} ${className}`;
  const content = (
    <>
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : Icon ? <Icon className="h-4 w-4" /> : null}
      {children}
      {IconRight && !loading ? <IconRight className="h-4 w-4" /> : null}
    </>
  );
  if (to) {
    return (
      <Link to={to} className={cls} {...rest}>
        {content}
      </Link>
    );
  }
  if (href) {
    return (
      <a href={href} className={cls} {...rest}>
        {content}
      </a>
    );
  }
  return (
    <button className={cls} disabled={loading || rest.disabled} {...rest}>
      {content}
    </button>
  );
}
