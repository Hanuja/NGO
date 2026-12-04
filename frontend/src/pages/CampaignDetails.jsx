import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays, Clock, Heart, MapPin, Share2, ShieldCheck, Users } from 'lucide-react';
import { PageHeader, ProgressBar, Reveal, SectionHeading } from '../components/common/Section';
import SmartImage from '../components/common/SmartImage';
import Loader from '../components/common/Loader';
import { EmptyState, ErrorState } from '../components/common/States';
import Button from '../components/common/Button';
import CampaignCard from '../components/campaigns/CampaignCard';
import useFetch from '../hooks/useFetch';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { campaignService } from '../services/campaignService';
import { daysLeft, formatDate, formatMoney, paragraphs } from '../utils/format';
import { iconFor } from '../constants';
import { useToast } from '../context/ToastContext';

export default function CampaignDetails() {
  const { id } = useParams();
  const notify = useToast();
  const { data: c, loading, error, reload } = useFetch(() => campaignService.get(id), [id]);
  useDocumentTitle(c?.title || 'Campaign');
  const related = useFetch(() => (c ? campaignService.list({ status: 'active', per_page: 4 }) : Promise.resolve({ data: [] })), [c?.id]);

  // Live sync: re-fetch verified totals every 30s so confirmed donations update progress automatically.
  useEffect(() => {
    const t = setInterval(reload, 30000);
    return () => clearInterval(t);
  }, [reload]);

  if (loading) return <><PageHeader title="Loading campaign…" /><Loader /></>;
  if (error) {
    return (
      <>
        <PageHeader title={error.status === 404 ? 'Campaign not found' : 'Something went wrong'} />
        <div className="container-page section pt-0">
          {error.status === 404 ? <EmptyState title="This campaign does not exist" message="It may have ended or been moved." action={<Button to="/campaigns">Browse campaigns</Button>} /> : <ErrorState error={error} onRetry={reload} />}
        </div>
      </>
    );
  }

  const hasGoal = Number(c.goal_amount) > 0;
  const left = daysLeft(c.end_date);
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: c.title, url });
      else {
        await navigator.clipboard.writeText(url);
        notify('Link copied to your clipboard.', 'info');
      }
    } catch {
      /* user cancelled */
    }
  };

  return (
    <>
      <PageHeader eyebrow={c.category_name || 'Campaign'} title={c.title} subtitle={c.summary} />
      <section className="section pt-4">
        <div className="container-page grid gap-12 lg:grid-cols-3">
          <article className="lg:col-span-2">
            <SmartImage src={c.image_url} alt={c.title} className="aspect-[16/9] rounded-[28px] shadow-card" icon={iconFor(c.category_icon)} seed={c.id} />
            <div className="mt-8 flex flex-wrap gap-3 text-sm text-muted">
              {c.location && <span className="chip"><MapPin className="h-3.5 w-3.5" /> {c.location}</span>}
              {c.start_date && <span className="chip"><CalendarDays className="h-3.5 w-3.5" /> Started {formatDate(c.start_date)}</span>}
              {left != null && left >= 0 && <span className="chip"><Clock className="h-3.5 w-3.5" /> {left} days left</span>}
            </div>
            <div className="prose-care mt-8 text-lg">
              {paragraphs(c.description).map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button to="/campaigns" variant="secondary" icon={ArrowLeft}>
                All campaigns
              </Button>
              <Button variant="outline" icon={Share2} onClick={share}>
                Share
              </Button>
            </div>
          </article>
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <div className="card p-7">
              <p className="text-sm text-muted">Raised so far</p>
              <p className="mt-1 font-serif text-4xl font-semibold text-navy">{formatMoney(c.raised_amount, c.currency || c.base_currency || 'USD')}</p>
              {hasGoal && (
                <>
                  <p className="mt-1 text-sm text-muted">of {formatMoney(c.goal_amount, c.currency)} goal</p>
                  <ProgressBar value={c.progress} className="mt-5 h-3" />
                  <div className="mt-2 flex items-center justify-between text-xs font-semibold">
                    <span className="text-royal">{c.progress ?? 0}% funded</span>
                    {Number(c.remaining_amount) > 0 && <span className="text-muted">{formatMoney(c.remaining_amount, c.currency)} remaining</span>}
                  </div>
                </>
              )}
              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-sky p-4">
                  <p className="text-xl font-semibold">{c.donation_count}</p>
                  <p className="text-xs text-muted">donations</p>
                </div>
                <div className="rounded-2xl bg-sky p-4">
                  <p className="flex items-center gap-1 text-xl font-semibold"><Users className="h-4 w-4 text-royal" /> {c.donor_count}</p>
                  <p className="text-xs text-muted">donors</p>
                </div>
              </div>
              {c.last_donation && (
                <p className="mt-3 text-xs text-muted">Last donation: <span className="font-semibold text-ink">{formatMoney(c.last_donation.amount, c.last_donation.currency)}</span> · {formatDate(c.last_donation.at)}</p>
              )}
              {c.status === 'active' ? (
                <Button to={`/donate?campaign=${c.id}`} variant="gold" size="lg" icon={Heart} className="mt-7 w-full">
                  Donate to this campaign
                </Button>
              ) : (
                <p className="mt-7 rounded-2xl bg-care-green/10 p-4 text-center text-sm font-semibold text-care-green">This campaign is complete — thank you!</p>
              )}
              <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted">
                <ShieldCheck className="h-3.5 w-3.5 text-care-green" /> Totals include verified payments only
              </p>
            </div>
          </aside>
        </div>
      </section>
      {related.data?.filter((r) => r.id !== c.id).length > 0 && (
        <section className="section bg-sky">
          <div className="container-page">
            <SectionHeading align="left" eyebrow="More ways to help" title="Other active campaigns" />
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {related.data.filter((r) => r.id !== c.id).slice(0, 3).map((r) => (
                <Reveal key={r.id}>
                  <CampaignCard campaign={r} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
