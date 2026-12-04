import { useState } from 'react';
import { Search } from 'lucide-react';
import { PageHeader, Reveal } from '../components/common/Section';
import { NewsCard } from '../components/campaigns/ContentCards';
import { CardSkeleton } from '../components/common/Loader';
import { EmptyState, ErrorState } from '../components/common/States';
import Pagination from '../components/common/Pagination';
import useFetch from '../hooks/useFetch';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { newsService } from '../services/newsService';

export default function News() {
  useDocumentTitle('News');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const { data, meta, loading, error, reload } = useFetch(() => newsService.list({ page, per_page: 9, search: query || undefined }), [page, query]);

  return (
    <>
      <PageHeader eyebrow="News" title="Updates from the field" subtitle="Announcements, programme updates and reports from MY PEOPLE." />
      <section className="section pt-4">
        <div className="container-page">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setQuery(search.trim());
            }}
            className="relative mx-auto mb-12 max-w-xl"
            role="search"
          >
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search news and press Enter" className="input pl-11" aria-label="Search news" />
          </form>
          {loading ? (
            <CardSkeleton count={6} />
          ) : error ? (
            <ErrorState error={error} onRetry={reload} />
          ) : !data?.length ? (
            <EmptyState title="No articles found" message={query ? 'Try a different search.' : 'News will appear here once published.'} />
          ) : (
            <>
              <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {data.map((a, i) => (
                  <Reveal key={a.id} delay={(i % 3) * 0.06}>
                    <NewsCard article={a} index={i} />
                  </Reveal>
                ))}
              </div>
              <Pagination meta={meta} onChange={setPage} />
            </>
          )}
        </div>
      </section>
    </>
  );
}
