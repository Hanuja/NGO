import { NavLink, useNavigate } from 'react-router-dom';
import { HandCoins, LayoutDashboard, LogOut, Mail, Megaphone, Settings, UserCircle, Users, Landmark, Check, Building2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const MENU = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard, permission: 'dashboard' },
  { to: '/admin/campaigns', label: 'Campaigns', icon: Megaphone, permission: 'content' },
  { to: '/admin/donations', label: 'Donation History', icon: HandCoins, permission: 'donations' },
    { to: '/admin/payment-releases', label: 'Organization Donation Approval', icon: HandCoins, permission: 'donations' },
  { to: '/admin/volunteers', label: 'Volunteers', icon: Users, permission: 'people' },
  { to: '/admin/messages', label: 'Messages', icon: Mail, permission: 'people' },
  { to: '/admin/organization', label: 'Payment Details', icon: Landmark, permission: 'settings' },
  { to: '/admin/settings', label: 'Settings', icon: Settings, permission: 'settings' },
  { to: '/admin/profile', label: 'Profile', icon: UserCircle },
];

export function SidebarContent({ onNavigate }) {
  const { can, logout } = useAuth();
  const navigate = useNavigate();

  const signOut = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="flex h-full flex-col bg-navy-900 text-white">
      <div className="flex items-center gap-3 px-5 py-5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white shadow-sm"><img src="/logo.png" alt="OUR PEOPLE logo" className="h-full w-full object-contain" /></span>
        <div className="leading-tight">
          <p className="font-serif text-base font-bold tracking-wide">OUR PEOPLE</p>
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-care-gold">Admin console</p>
        </div>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4" aria-label="Admin navigation">
        {MENU.filter((m) => !m.permission || can(m.permission)).map((m) => (
          <NavLink
            key={m.to}
            to={m.to}
            onClick={onNavigate}
            className={({ isActive }) => `group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-200 ${isActive ? 'bg-white text-navy shadow-soft' : 'text-white/70 hover:bg-white/10 hover:text-white'}`}
          >
            <m.icon className="h-[18px] w-[18px] transition-transform duration-200 group-hover:scale-110" />
            {m.label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3">
        <button onClick={signOut} className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-white/70 transition hover:bg-care-red hover:text-white">
          <LogOut className="h-[18px] w-[18px]" /> Logout
        </button>
      </div>
    </div>
  );
}

export default function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">
      <SidebarContent />
    </aside>
  );
}
