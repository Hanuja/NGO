import { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';

/** Debounced search input. */
export default function SearchBar({ value = '', onChange, placeholder = 'Search…', delay = 350, className = '' }) {
  const [text, setText] = useState(value);
  const last = useRef(value);
  const cb = useRef(onChange);
  cb.current = onChange;

  useEffect(() => {
    const trimmed = text.trim();
    if (trimmed === last.current) return undefined;
    const t = setTimeout(() => {
      last.current = trimmed;
      cb.current(trimmed);
    }, delay);
    return () => clearTimeout(t);
  }, [text, delay]);

  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
      <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="input pl-10 pr-9" />
      {text && (
        <button onClick={() => setText('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink" aria-label="Clear search">
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
