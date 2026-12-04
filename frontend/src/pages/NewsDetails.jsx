import { useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, User } from 'lucide-react';
import { PageHeader, SectionHeading } from '../components/common/Section';
import SmartImage from '../components/common/SmartImage';
import Loader from '../components/common/Loader';
import { EmptyState, ErrorState } from '../components/common/States';
import Button from '../components/common/Button';
import { NewsCard } from '../components/campaigns/ContentCards';
import useFetch from '../hooks/useFetch';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { newsService } from '../services/newsService';
import { formatDate, paragraphs } from '../utils/format';

export default function NewsDetails() {
  const { slug } = useParams();
  const { data: a, loading, error, reload } = useFetch(() => newsService.get(slug), [slug]);
  useDocumentTitle(a?.title || 'News');
  const more = useFetch(() => newsService.list({ per_page: 4 }), [slug]);

  if (loading) return <><PageHeader title="Loading article…" /><Loader /></>;
  if (error) {
    return (
      <>
        <PageHeader title={error.status === 404 ? 'Article not found' : 'Something went wrong'} />
        <div className="container-page section pt-0">
          {error.status === 404 ? <EmptyState title="This article does not exist" action={<Button to="/news">All news</Button>} /> : <ErrorState error={error} onRetry={reload} />}
        </div>
      </>
    );
  }

  const others = (more.data || []).filter((x) => x.id !== a.id).slice(0, 3);
  return (
    <>
      <PageHeader eyebrow={a.category || 'News'} title={a.title}>
        <div className="mt-6 flex flex-wrap justify-center gap-5 text-sm text-white/70">
          <span className="flex items-center gap-1.5"><Calendar className="h-4 w-4" /> {formatDate(a.published_at)}</span>
          {a.author && <span className="flex items-center gap-1.5"><User className="h-4 w-4" /> {a.author}</span>}
        </div>
      </PageHeader>
      <article className="section pt-4">
        <div className="container-page max-w-3xl">
          <SmartImage src={a.image_url} alt={a.title} className="aspect-[16/9] rounded-[28px] shadow-card" seed={a.id} />
          {a.excerpt && <p className="mt-10 font-serif text-xl leading-9 text-ink">{a.excerpt}</p>}
          <div className="prose-care mt-6 text-lg">
            {paragraphs(a.content).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          <Button to="/news" variant="secondary" icon={ArrowLeft} className="mt-6">
            All news
          </Button>
        </div>
      </article>
      {others.length > 0 && (
        <section className="section bg-sky">
          <div className="container-page">
            <SectionHeading align="left" title="More news" />
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {others.map((o, i) => (
                <NewsCard key={o.id} article={o} index={i} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
