import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';

export const CURRENCIES = [
  { code: 'LKR', symbol: 'රු', name: 'Sri Lankan Rupee' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
];

const KEY = 'cp_display_currency';

export function getDisplayCurrency() {
  return localStorage.getItem(KEY) || 'LKR';
}

export default function CurrencySwitcher({ solid = false }) {
  const [code, setCode] = useState(getDisplayCurrency());
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const current = CURRENCIES.find((c) => c.code === code) || CURRENCIES[0];

  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const pick = (c) => {
    setCode(c.code);
    localStorage.setItem(KEY, c.code);
    window.dispatchEvent(new CustomEvent('currency-change', { detail: c.code }));
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition ${
          solid ? 'text-navy hover:bg-sky' : 'text-white hover:bg-white/10'
        }`}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className="text-base">{current.symbol}</span>
        <span className="hidden sm:inline">{current.code}</span>
        <ChevronDown className="h-3.5 w-3.5 opacity-70" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full z-50 mt-2 w-52 overflow-hidden rounded-2xl border border-[#DCE4EE] bg-white shadow-[0_16px_40px_-16px_rgba(7,22,41,0.35)]"
            role="listbox"
          >
            <p className="border-b border-[#E2E8F0] px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#64748B]">Display Currency</p>
            {CURRENCIES.map((c) => (
              <button
                key={c.code}
                type="button"
                role="option"
                aria-selected={c.code === code}
                onClick={() => pick(c)}
                className={`flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition hover:bg-[#EFF6FF] ${c.code === code ? 'bg-[#EFF6FF] font-bold text-[#071629]' : 'text-[#102A43]'}`}
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#071629] text-sm font-bold text-white">{c.symbol}</span>
                <span>
                  <span className="block font-semibold">{c.code} {c.symbol}</span>
                  <span className="block text-[11px] text-[#64748B]">{c.name}</span>
                </span>
                {c.code === code && <span className="ml-auto h-2 w-2 rounded-full bg-[#1D4ED8]" />}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
