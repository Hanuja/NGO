import { ChevronLeft, ChevronRight } from 'lucide-react';
import Button from './Button';

export default function Pagination({ meta, onChange }) {
  if (!meta || meta.total === undefined) return null;
  const from = meta.total === 0 ? 0 : (meta.page - 1) * meta.per_page + 1;
  const to = Math.min(meta.total, meta.page * meta.per_page);
  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-navy-100 px-5 py-3 text-sm text-muted sm:flex-row">
      <p>
        Showing <b className="text-ink">{from}</b>–<b className="text-ink">{to}</b> of <b className="text-ink">{meta.total}</b>
      </p>
      <div className="flex items-center gap-2">
        <Button variant="secondary" size="sm" icon={ChevronLeft} disabled={meta.page <= 1} onClick={() => onChange(meta.page - 1)}>
          Previous
        </Button>
        <span className="px-1">
          {meta.page} / {meta.total_pages}
        </span>
        <Button variant="secondary" size="sm" disabled={meta.page >= meta.total_pages} onClick={() => onChange(meta.page + 1)}>
          Next <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
