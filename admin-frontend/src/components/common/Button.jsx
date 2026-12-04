import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary: 'bg-navy text-white hover:bg-navy-700 shadow-soft',
  secondary: 'bg-white text-navy ring-1 ring-navy-200/80 hover:bg-sky',
  ghost: 'text-navy hover:bg-sky',
  danger: 'bg-care-red text-white hover:brightness-95',
  dangerGhost: 'text-care-red hover:bg-care-red/10',
};
const SIZES = { sm: 'px-3 py-1.5 text-xs', md: 'px-4 py-2.5 text-sm' };

export default function Button({ to, variant = 'primary', size = 'md', loading = false, icon: Icon, className = '', children, type = 'button', ...rest }) {
  const cls = `inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none ${VARIANTS[variant]} ${SIZES[size]} ${className}`;
  const content = (
    <>
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : Icon ? <Icon className="h-4 w-4" /> : null}
      {children}
    </>
  );
  if (to) {
    return (
      <Link to={to} className={cls} {...rest}>
        {content}
      </Link>
    );
  }
  return (
    <button type={type} className={cls} {...rest} disabled={loading || rest.disabled}>
      {content}
    </button>
  );
}
