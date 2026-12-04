import { useParams } from 'react-router-dom';
import { ArrowLeft, Heart, MapPin, Users } from 'lucide-react';
import { PageHeader, Reveal, SectionHeading } from '../components/common/Section';
import SmartImage from '../components/common/SmartImage';
import Loader from '../components/common/Loader';
import { EmptyState, ErrorState } from '../components/common/States';
import Button from '../components/common/Button';
import CampaignCard from '../components/campaigns/CampaignCard';
import { StoryCard } from '../components/campaigns/ContentCards';
import useFetch from '../hooks/useFetch';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { programService } from '../services/programService';
import { campaignService } from '../services/campaignService';
import { impactService } from '../services/newsService';
import { formatNumber, paragraphs } from '../utils/format';
import { iconFor } from '../constants';
import { PROGRAM_SLUG_ALIASES } from '../constants/programs';

export default function ProgramDetails() {
  const { id: param } = useParams();
  const id = PROGRAM_SLUG_ALIASES[param] || param;
  const { data: p, loading, error, reload } = useFetch(() => programService.get(id), [id]);
  useDocumentTitle(p?.title || 'Program');
  const campaigns = useFetch(() => (p?.category_id ? campaignService.list({ category_id: p.category_id, status: 'active', per_page: 3 }) : Promise.resolve({ data: [] })), [p?.category_id]);
  const stories = useFetch(() => (p?.id ? impactService.list({ program_id: p.id, per_page: 3 }) : Promise.resolve({ data: [] })), [p?.id]);

  if (loading) return <><PageHeader title="Loading program…" /><Loader /></>;
  if (error) {
    return (
      <>
        <PageHeader title={error.status === 404 ? 'Program not found' : 'Something went wrong'} />
        <div className="container-page section pt-0">
          {error.status === 404 ? <EmptyState title="This program does not exist" message="It may have been moved or is no longer active." action={<Button to="/programs">View all programs</Button>} /> : <ErrorState error={error} onRetry={reload} />}
        </div>
      </>
    );
  }
  const Icon = iconFor(p.icon);

  return (
    <>
      <PageHeader eyebrow={p.category_name || 'Program'} title={p.title} subtitle={p.summary} />
      <section className="section pt-4">
        <div className="container-page grid gap-12 lg:grid-cols-3">
          <article className="lg:col-span-2">
            <SmartImage src={p.image_url} alt={p.title} className="aspect-[16/9] rounded-[28px] shadow-card" icon={Icon} seed={p.id} />
            <div className="prose-care mt-10 text-lg">
              {paragraphs(p.description).map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
            <Button to="/programs" variant="secondary" icon={ArrowLeft} className="mt-4">
              All programs
            </Button>
          </article>
          <aside className="space-y-6 lg:sticky lg:top-28 lg:self-start">
            <div className="card p-7">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-navy text-white">
                <Icon className="h-6 w-6" />
              </span>
              <h3 className="mt-5 text-xl font-semibold">Program at a glance</h3>
              <dl className="mt-5 space-y-4 text-sm">
                {p.location && (
                  <div className="flex gap-3">
                    <MapPin className="h-5 w-5 text-royal" />
                    <div>
                      <dt className="text-muted">Where we work</dt>
                      <dd className="font-semibold">{p.location}</dd>
                    </div>
                  </div>
                )}
                {p.beneficiaries_count != null && (
                  <div className="flex gap-3">
                    <Users className="h-5 w-5 text-royal" />
                    <div>
                      <dt className="text-muted">People reached</dt>
                      <dd className="font-semibold">{formatNumber(p.beneficiaries_count)}</dd>
                    </div>
                  </div>
                )}
              </dl>
              <Button to={`/donate${p.category_slug ? `?cause=${p.category_slug}` : ''}`} variant="gold" icon={Heart} className="mt-7 w-full">
                Support this program
              </Button>
              <Button to="/volunteer" variant="outline" className="mt-3 w-full">
                Volunteer with us
              </Button>
            </div>
          </aside>
        </div>
      </section>

      {campaigns.data?.length > 0 && (
        <section className="section bg-sky">
          <div className="container-page">
            <SectionHeading align="left" eyebrow="Get involved" title="Related campaigns" />
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {campaigns.data.map((c) => (
                <Reveal key={c.id}>
                  <CampaignCard campaign={c} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}
      {stories.data?.length > 0 && (
        <section className="section">
          <div className="container-page">
            <SectionHeading align="left" eyebrow="Impact" title="Stories from this program" />
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {stories.data.map((s, i) => (
                <StoryCard key={s.id} story={s} index={i} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
