import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, ChevronDown, MapPin, Search } from 'lucide-react';
import { COUNTRIES, currencyDisplaySymbol, getCountry, getCurrency } from '../../utils/countries';

export default function CountrySelect({ value, onChange, error, suggested = false, name = 'country', label = 'Country', countries = COUNTRIES }) {
  const id = useId();
  const listId = `${id}-countries`;
  const rootRef = useRef(null);
  const inputRef = useRef(null);
  const suppressFocusOpenRef = useRef(false);
  const reducedMotion = useReducedMotion();
  const selected = getCountry(value);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    const list = countries || COUNTRIES;
    if (!search) return list;
    return list.filter((country) =>
      country.name.toLowerCase().includes(search)
      || country.code.toLowerCase().includes(search)
      || country.currency.toLowerCase().includes(search)
      || getCurrency(country.currency)?.name.toLowerCase().includes(search)
      || currencyDisplaySymbol(country.currency).toLowerCase().includes(search)
      || country.dialCode.includes(search),
    );
  }, [query, countries]);

  useEffect(() => {
    const close = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const choose = (country) => {
    onChange(country.code);
    setQuery('');
    setOpen(false);
    if (document.activeElement !== inputRef.current) {
      suppressFocusOpenRef.current = true;
      inputRef.current?.focus();
    }
  };

  const onKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const nextIndex = open ? Math.min(activeIndex + 1, filtered.length - 1) : 0;
      setOpen(true);
      setActiveIndex(Math.max(nextIndex, 0));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === 'Enter' && open && filtered[activeIndex]) {
      event.preventDefault();
      choose(filtered[activeIndex]);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div
      ref={rootRef}
      className="relative min-w-0"
      onBlur={(event) => {
        if (!rootRef.current?.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-[#0B1F3A]">
        {label} <span className="text-[#315F91]">*</span>
      </label>
      <div className={`relative rounded-2xl border bg-white shadow-sm transition focus-within:ring-4 ${error ? 'border-[#315F91] focus-within:ring-[#315F91]/10' : 'border-[#142F50]/15 focus-within:border-[#315F91] focus-within:ring-[#315F91]/10'}`}>
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-xl leading-none" aria-hidden="true">
          {selected && !open ? selected.flag : <Search className="h-4 w-4 text-[#315F91]" />}
        </span>
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && filtered[activeIndex] ? `${listId}-${activeIndex}` : undefined}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : suggested ? `${id}-hint` : undefined}
          autoComplete="country"
          placeholder="Search country or currency"
          value={open ? query : selected ? (label === 'Currency' ? getCurrency(selected.currency)?.name || selected.currency : selected.name) : ''}
          onFocus={() => {
            if (suppressFocusOpenRef.current) {
              suppressFocusOpenRef.current = false;
              return;
            }
            setOpen(true);
            setQuery('');
          }}
          onChange={(event) => { setQuery(event.target.value); setOpen(true); }}
          onKeyDown={onKeyDown}
          className="w-full rounded-2xl bg-transparent py-3.5 pl-12 pr-28 text-[15px] text-[#0B1F3A] outline-none placeholder:text-[#315F91]/60"
        />
        {selected && !open && (
          <span className="pointer-events-none absolute right-11 top-1/2 -translate-y-1/2 rounded-lg bg-[#EAF1F8] px-2 py-1 text-xs font-bold text-[#315F91]">
            {selected.currency} <span className="font-medium">{currencyDisplaySymbol(selected.currency)}</span>
          </span>
        )}
        <ChevronDown className={`pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#315F91] transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </div>
      <input type="hidden" name={name} value={value || ''} />
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={listId}
            role="listbox"
            initial={reducedMotion ? false : { opacity: 0, y: -6, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -4, scale: 0.99 }}
            transition={{ duration: reducedMotion ? 0 : 0.16 }}
            className="absolute z-30 mt-2 max-h-[min(75vh,38rem)] w-full overflow-y-auto rounded-2xl border border-white/70 bg-white/95 p-1.5 shadow-[0_20px_45px_-20px_rgba(7,23,43,0.35)] backdrop-blur-xl"
          >
            {filtered.length ? filtered.map((country, index) => (
              <button
                type="button"
                id={`${listId}-${index}`}
                role="option"
                aria-selected={country.code === value}
                key={country.code}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => choose(country)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${country.code === value ? 'bg-[#EAF1F8]' : ''} ${index === activeIndex ? 'bg-[#EAF1F8]' : 'hover:bg-[#F3F7FB]'}`}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span className="text-2xl leading-none" aria-hidden="true">{country.flag}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-[#0B1F3A]">{country.name}</span>
                    <span className="mt-0.5 block text-xs text-[#315F91]">{country.currency} <span className="font-medium">({currencyDisplaySymbol(country.currency)})</span></span>
                  </span>
                </span>
                {country.code === value && <Check className="h-4 w-4 shrink-0 text-[#315F91]" aria-hidden="true" />}
              </button>
            )) : <p className="px-3 py-4 text-sm text-[#315F91]">No countries match your search.</p>}
          </motion.div>
        )}
      </AnimatePresence>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-[#315F91]">{error}</p>
      ) : suggested && selected ? (
        <p id={`${id}-hint`} className="mt-1.5 flex items-center gap-1.5 text-xs text-[#315F91]"><MapPin className="h-3.5 w-3.5" /> Suggested from your IP. You can change this.</p>
      ) : null}
    </div>
  );
}
