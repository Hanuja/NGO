export default function Loader({ label = 'Loading…', className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 py-16 text-muted ${className}`} role="status">
      <span className="relative flex h-10 w-10">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-royal/20" />
        <span className="relative inline-flex h-10 w-10 animate-spin rounded-full border-4 border-navy-100 border-t-navy" />
      </span>
      <span className="text-sm">{label}</span>
    </div>
  );
}

/** Skeleton grid shown while card lists load. */
export function CardSkeleton({ count = 3 }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card animate-pulse overflow-hidden">
          <div className="h-48 bg-navy-50" />
          <div className="space-y-3 p-6">
            <div className="h-3 w-1/3 rounded bg-navy-100" />
            <div className="h-5 w-3/4 rounded bg-navy-100" />
            <div className="h-3 w-full rounded bg-navy-50" />
            <div className="h-3 w-5/6 rounded bg-navy-50" />
          </div>
        </div>
      ))}
    </div>
  );
}
