import { useState } from 'react';
import { Search, ChevronDown } from 'lucide-react';
import CountryFlag from './CountryFlag';

export default function CurrencySelect({ value, onChange, currencies, label, disabled = false }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const selected = currencies.find((c) => c.currency_code === value);

  const filtered = currencies.filter(
    (c) =>
      c.currency_code.toLowerCase().includes(search.toLowerCase()) ||
      c.currency_name.toLowerCase().includes(search.toLowerCase())
  );

  const handleSelect = (code) => {
    onChange(code);
    setOpen(false);
    setSearch('');
  };

  return (
    <div className="relative">
      {label && <label className="label">{label}</label>}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        disabled={disabled}
        className="input flex items-center justify-between text-left"
      >
        {selected ? (
          <span className="flex items-center gap-2">
            <CountryFlag flag={selected.flag} code={selected.currency_code} />
            <span className="font-semibold">{selected.currency_code}</span>
            <span className="text-sm text-muted">• {selected.country_name}</span>
          </span>
        ) : (
          <span className="text-muted">Select currency</span>
        )}
        <ChevronDown className="h-4 w-4 text-muted" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40 bg-transparent" onClick={() => setOpen(false)} />
          <div className="absolute z-50 mt-2 w-full rounded-xl border border-navy-100 bg-white p-2 shadow-lg">
            <div className="relative mb-2">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search currencies..."
                className="input w-full !pl-9 !py-2"
                autoFocus
              />
            </div>
            <div className="max-h-60 overflow-y-auto">
              {filtered.length === 0 ? (
                <p className="px-3 py-2 text-sm text-muted">No currencies found</p>
              ) : (
                filtered.map((c) => (
                  <button
                    key={c.currency_code}
                    type="button"
                    onClick={() => handleSelect(c.currency_code)}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left hover:bg-sky/60 transition-colors"
                  >
                    <span className="font-semibold">{c.currency_code}</span>
                    <span className="text-sm text-muted">{c.currency_name}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
