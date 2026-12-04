import { Link } from 'react-router-dom';
import { ExternalLink, Menu } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const PUBLIC_SITE = import.meta.env.VITE_PUBLIC_SITE_URL || 'http://localhost:5173';

export default function Header({ onMenu }) {
  const { admin } = useAuth();
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-navy-100 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
      <button onClick={onMenu} className="rounded-xl p-2 text-navy hover:bg-sky lg:hidden" aria-label="Open menu">
        <Menu className="h-6 w-6" />
      </button>
      <p className="hidden text-sm text-muted sm:block">
        Welcome back, <span className="font-semibold text-ink">{admin?.name}</span>
      </p>
      <div className="ml-auto flex items-center gap-3">
        <a href={PUBLIC_SITE} target="_blank" rel="noopener noreferrer" className="hidden items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-navy transition-all duration-200 hover:-translate-y-0.5 hover:bg-sky sm:inline-flex">
          View website <ExternalLink className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
        </a>
        <Link to="/admin/profile" className="flex items-center gap-3 rounded-xl p-1.5 pr-3 transition-colors duration-200 hover:bg-sky">
          <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-navy text-sm font-semibold text-white">
            {admin?.avatar_url ? <img src={admin.avatar_url} alt="" className="h-full w-full object-cover" /> : admin?.name?.slice(0, 1)}
          </span>
          <span className="hidden leading-tight md:block">
            <span className="block text-sm font-semibold">{admin?.name}</span>
            <span className="block text-xs capitalize text-muted">{admin?.role?.replace('_', ' ')}</span>
          </span>
        </Link>
      </div>
    </header>
  );
}
