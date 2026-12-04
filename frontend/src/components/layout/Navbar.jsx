
import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Menu, Search } from 'lucide-react';

import Logo from './Logo';
import MobileMenu from './MobileMenu';
import Button from '../common/Button';
import CurrencySwitcher from './CurrencySwitcher';
import SearchBar from '../common/Search';
import { NAV_LINKS } from '../../constants';

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  const solid = scrolled || open;

  const link = ({ isActive }) =>
    `relative rounded-lg px-3 py-2 text-sm font-semibold transition-all duration-300 ${
      solid
        ? isActive
          ? 'text-navy'
          : 'text-muted hover:text-navy'
        : isActive
          ? 'text-white'
          : 'text-white/80 hover:text-white'
    } ${
      isActive
        ? 'after:absolute after:inset-x-3 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-care-gold'
        : ''
    }`;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        solid
          ? 'bg-white/95 shadow-soft backdrop-blur'
          : 'bg-transparent'
      }`}
    >
      <div className="container-page grid h-20 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-6">

        {/* Logo */}
        <div className="justify-self-start lg:-ml-2 xl:-ml-3 min-[1200px]:-translate-x-1">
          <Logo light={!solid} />
        </div>

        {/* Desktop Navigation — centered in the middle column */}
        <nav
          className="hidden items-center justify-center gap-1 lg:flex"
          aria-label="Main navigation"
        >
          {NAV_LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === '/'}
              className={link}
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        {/* Action Buttons */}
        <div className="flex items-center justify-self-end gap-4">

          {/* Search — desktop only */}
          <button
            onClick={() => setSearchOpen(true)}
            className={`hidden rounded-xl p-2 transition lg:block ${
              solid
                ? 'text-navy hover:bg-sky'
                : 'text-white hover:bg-white/10'
            }`}
            aria-label="Open search"
          >
            <Search className="h-5 w-5" />
          </button>

          <CurrencySwitcher solid={solid} />

          <Button
            to="/volunteer"
            variant={solid ? 'outline' : 'ghostLight'}
            size="sm"
            className="hidden md:inline-flex"
          >
            Volunteer
          </Button>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setOpen((v) => !v)}
            className={`rounded-xl p-2 lg:hidden ${
              solid
                ? 'text-navy hover:bg-sky'
                : 'text-white hover:bg-white/10'
            }`}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
          >
            <Menu className="h-6 w-6" />
          </button>

        </div>
      </div>

      {/* Mobile Navigation */}
      <MobileMenu
        open={open}
        onClose={() => setOpen(false)}
      />

      {/* Search Bar */}
      <SearchBar isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
  );
}