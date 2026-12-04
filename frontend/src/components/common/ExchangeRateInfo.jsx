import { Calendar, Clock, AlertCircle } from 'lucide-react';

export default function ExchangeRateInfo({ rate, rateDate, fetchedAt, source }) {
  return (
    <div className="rounded-xl border border-navy-100 bg-sky/60 px-4 py-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Exchange Rate</p>
          <p className="mt-1 text-2xl font-bold text-ink">{rate}</p>
        </div>
        <div className="text-right">
          <div className="flex items-center gap-1 text-xs text-muted">
            <Calendar className="h-3.5 w-3.5" />
            <span>{rateDate}</span>
          </div>
          <div className="flex items-center gap-1 text-xs text-muted mt-1">
            <Clock className="h-3.5 w-3.5" />
            <span>{new Date(fetchedAt).toLocaleTimeString()}</span>
          </div>
        </div>
      </div>
      {source === 'stale_cache' && (
        <div className="mt-2 flex items-center gap-2 text-xs text-care-orange">
          <AlertCircle className="h-3.5 w-3.5" />
          <span>Rate from previous day (API unavailable)</span>
        </div>
      )}
    </div>
  );
}
