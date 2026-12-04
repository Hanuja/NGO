import { AnimatePresence, motion } from 'framer-motion';
import { NavLink } from 'react-router-dom';
import { Heart, Users, X } from 'lucide-react';
import { NAV_LINKS } from '../../constants';
import Button from '../common/Button';
import Logo from './Logo';

export default function MobileMenu({ open, onClose }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-ink/40 backdrop-blur-sm" onClick={onClose} />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.3 }}
            className="absolute right-0 top-0 flex h-full w-[86%] max-w-sm flex-col bg-white p-6 shadow-card"
            aria-label="Mobile navigation"
          >
            <div className="mb-8 flex items-center justify-between">
              <Logo />
              <button onClick={onClose} className="rounded-xl p-2 text-navy hover:bg-sky" aria-label="Close menu">
                <X className="h-6 w-6" />
              </button>
            </div>
            <nav className="flex flex-col gap-1">
              {NAV_LINKS.filter((l) => l.to !== '/Donation' && l.to !== '/donate').map((l) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  end={l.to === '/'}
                  onClick={onClose}
                  className={({ isActive }) => `rounded-xl px-4 py-3 text-base font-semibold ${isActive ? 'bg-sky text-navy' : 'text-ink hover:bg-sky'}`}
                >
                  {l.label}
                </NavLink>
              ))}
            </nav>
            <div className="mt-auto grid gap-3 pt-8">
              <Button to="/donate" variant="gold" icon={Heart} onClick={onClose}>
                Donate now
              </Button>
              <Button to="/volunteer" variant="outline" icon={Users} onClick={onClose}>
                Become a volunteer
              </Button>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
