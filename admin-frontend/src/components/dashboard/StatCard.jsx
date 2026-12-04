import { Link } from 'react-router-dom';

export default function StatCard({ icon: Icon, label, value, hint, tone = 'bg-navy/10 text-navy', to }) {
  const body = (
    <div className="card group flex h-full items-start gap-4 p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-card">
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6 ${tone}`}>
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="text-sm text-muted">{label}</p>
        <p className="mt-1 break-words text-2xl font-bold text-ink">{value}</p>
        {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
      </div>
    </div>
  );
  return to ? <Link to={to} className="block h-full">{body}</Link> : body;
}
