import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';
import Button from './Button';

export function ErrorState({ error, onRetry, title = 'We could not load this content' }) {
  return (
    <div className="card mx-auto flex max-w-lg flex-col items-center px-6 py-12 text-center">
      <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-care-red/10 text-care-red">
        <AlertTriangle className="h-7 w-7" />
      </span>
      <h3 className="text-xl font-semibold">{title}</h3>
      <p className="mt-2 text-sm text-muted">{error?.message || 'Please try again in a moment.'}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" icon={RefreshCw} className="mt-6" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ title = 'Nothing here yet', message = 'Please check back soon.', icon: Icon = Inbox, action }) {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center rounded-card border-2 border-dashed border-navy-100 px-6 py-14 text-center">
      <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-sky text-navy">
        <Icon className="h-7 w-7" />
      </span>
      <h3 className="text-xl font-semibold">{title}</h3>
      <p className="mt-2 text-sm text-muted">{message}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
