import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, Users } from 'lucide-react';
import SmartImage from '../common/SmartImage';
import { ProgressBar } from '../common/Section';
import { formatMoney, truncate } from '../../utils/format';
import { iconFor } from '../../constants';

export default function CampaignCard({ campaign }) {
  const c = campaign;
  const hasGoal = Number(c.goal_amount) > 0;
  return (
    <article className="card group flex h-full flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-card">
      <Link to={`/campaign/${c.slug}`} className="block" tabIndex={-1} aria-hidden="true">
        <SmartImage src={c.image_url} alt={c.title} className="h-52" seed={c.id} icon={iconFor(c.category_icon)}>
          {c.category_name && <span className="chip absolute left-4 top-4 bg-white/95 shadow-soft">{c.category_name}</span>}
          {c.status === 'completed' && <span className="chip absolute right-4 top-4 bg-care-green text-white">Completed</span>}
        </SmartImage>
      </Link>
      <div className="flex flex-1 flex-col p-6">
        {c.location && (
          <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted">
            <MapPin className="h-3.5 w-3.5" /> {c.location}
          </p>
        )}
        <h3 className="text-xl font-semibold leading-snug">
          <Link to={`/campaign/${c.slug}`} className="hover:text-navy">
            {c.title}
          </Link>
        </h3>
        <p className="mt-3 flex-1 text-sm leading-6 text-muted">{truncate(c.summary, 130)}</p>

        <div className="mt-6">
          {hasGoal && (
            <>
              <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                <span className="text-muted">Progress</span>
                <span className="text-royal">{c.progress ?? 0}%</span>
              </div>
              <ProgressBar value={c.progress} />
            </>
          )}
          <div className="mt-3 flex items-end justify-between text-sm">
            <div>
              <p className="font-semibold text-ink">{formatMoney(c.raised_amount, c.currency || c.base_currency || 'USD')}</p>
              <p className="text-xs text-muted">{hasGoal ? `of ${formatMoney(c.goal_amount, c.currency)} target` : 'raised so far'}</p>
            </div>
            <p className="flex items-center gap-1 text-xs text-muted">
              <Users className="h-3.5 w-3.5" /> {c.donor_count} {Number(c.donor_count) === 1 ? 'donor' : 'donors'}
            </p>
          </div>
        </div>
        <div className="mt-6 flex gap-3">
          {c.status === 'active' && (
            <Link to={`/donate?campaign=${c.id}`} className="flex-1 rounded-xl bg-navy px-4 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-navy-700">
              Donate
            </Link>
          )}
          <Link to={`/campaign/${c.slug}/history`} className="inline-flex items-center justify-center gap-1 rounded-xl px-4 py-2.5 text-sm font-semibold text-navy transition hover:bg-sky">
            Donation History <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
