import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';
import Button from './Button';

/**
 * columns: [{ key, header, render?(row), className? }]
 * Handles loading, error and empty states.
 */
export default function DataTable({ columns, rows, loading, error, onRetry, emptyMessage = 'No records found.', onRowClick, rowKey = 'id' }) {
  if (error) {
    return (
      <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
        <AlertTriangle className="h-8 w-8 text-care-red" />
        <p className="text-sm text-muted">{error.message}</p>
        {onRetry && (
          <Button variant="secondary" size="sm" icon={RefreshCw} onClick={onRetry}>
            Try again
          </Button>
        )}
      </div>
    );
  }
  if (loading && !rows?.length) {
    return (
      <div className="animate-pulse px-5 py-4" role="status" aria-label="Loading records">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-4 border-b border-navy-50 py-3.5 last:border-0">
            {columns.map((c, ci) => (
              <div
                key={c.key}
                className="h-4 rounded-md bg-navy-100/80"
                style={{ flex: ci === columns.length - 1 ? '0 0 30%' : 1, maxWidth: ci === columns.length - 1 ? '8rem' : undefined }}
              />
            ))}
          </div>
        ))}
      </div>
    );
  }
  if (!rows?.length) {
    return (
      <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
        <Inbox className="h-9 w-9 text-navy-200" />
        <p className="text-sm text-muted">{emptyMessage}</p>
      </div>
    );
  }
  return (
    <div className={`overflow-x-auto transition-opacity ${loading ? 'opacity-50' : ''}`}>
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-navy-100 bg-sky/70 text-xs uppercase tracking-wider text-muted">
            {columns.map((c) => (
              <th key={c.key} scope="col" className={`px-5 py-3 font-semibold ${c.className || ''}`}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-navy-50">
          {rows.map((row) => (
            <tr key={row[rowKey]} onClick={onRowClick ? () => onRowClick(row) : undefined} className={`transition hover:bg-sky/50 ${onRowClick ? 'cursor-pointer' : ''}`}>
              {columns.map((c) => (
                <td key={c.key} className={`px-5 py-3.5 align-middle ${c.className || ''}`}>
                  {c.render ? c.render(row) : (row[c.key] ?? '—')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
