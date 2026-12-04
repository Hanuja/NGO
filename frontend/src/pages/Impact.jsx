import { useState } from 'react';
import { MapPin, User } from 'lucide-react';
import { ImpactStats } from '../components/home/HomeSections';
import { PageHeader, Reveal } from '../components/common/Section';
import { StoryCard } from '../components/campaigns/ContentCards';
import { CardSkeleton } from '../components/common/Loader';
import { EmptyState, ErrorState } from '../components/common/States';
import Pagination from '../components/common/Pagination';
import Modal from '../components/common/Modal';
import SmartImage from '../components/common/SmartImage';
import Button from '../components/common/Button';
import useFetch from '../hooks/useFetch';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { impactService } from '../services/newsService';
import { siteService } from '../services/contactService';
import { formatDate, paragraphs } from '../utils/format';

export default function Impact() {
  useDocumentTitle('Impact stories');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const stats = useFetch(() => siteService.stats(), []);
  const { data, meta, loading, error, reload } = useFetch(() => impactService.list({ page, per_page: 9 }), [page]);

  return (
    <>
      <PageHeader eyebrow="Impact" title="Stories of change" subtitle="Behind every number is a person. These stories are shared with the consent of the people and communities we serve." />
      <section className="section pt-4">
        <div className="container-page">
          {loading ? (
            <CardSkeleton count={6} />
          ) : error ? (
            <ErrorState error={error} onRetry={reload} />
          ) : !data?.length ? (
            <EmptyState title="Stories coming soon" message="Our field teams are gathering stories to share." />
          ) : (
            <>
              <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {data.map((s, i) => (
                  <Reveal key={s.id} delay={(i % 3) * 0.06}>
                    <StoryCard story={s} index={i} onOpen={setOpen} />
                  </Reveal>
                ))}
              </div>
              <Pagination meta={meta} onChange={setPage} />
            </>
          )}
        </div>
      </section>
      <ImpactStats stats={stats.data} loading={stats.loading} />
      <section className="section text-center">
        <div className="container-page max-w-2xl">
          <h2 className="text-3xl font-semibold">Help write the next story</h2>
          <p className="mt-4 text-muted">Your support makes stories like these possible.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button to="/donate" variant="gold">Donate</Button>
            <Button to="/volunteer" variant="outline">Volunteer</Button>
          </div>
        </div>
      </section>

      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.title || ''} maxWidth="max-w-2xl">
        {open && (
          <article>
            <SmartImage src={open.image_url} alt={open.title} className="aspect-[16/9] rounded-2xl" seed={open.id} />
            <div className="mt-5 flex flex-wrap gap-3 text-xs text-muted">
              {open.beneficiary_name && <span className="chip"><User className="h-3.5 w-3.5" /> {open.beneficiary_name}</span>}
              {open.location && <span className="chip"><MapPin className="h-3.5 w-3.5" /> {open.location}</span>}
              {open.published_at && <span className="chip">{formatDate(open.published_at)}</span>}
            </div>
            <div className="prose-care mt-6">
              {paragraphs(open.content || open.summary).map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </article>
        )}
      </Modal>
    </>
  );
}
