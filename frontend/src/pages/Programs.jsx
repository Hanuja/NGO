import { useState } from 'react';
import { Search } from 'lucide-react';
import { PageHeader, Reveal } from '../components/common/Section';
import { ProgramCard } from '../components/campaigns/ContentCards';
import { CardSkeleton } from '../components/common/Loader';
import { EmptyState, ErrorState } from '../components/common/States';
import Pagination from '../components/common/Pagination';
import useFetch from '../hooks/useFetch';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { programService } from '../services/programService';

export default function Programs() {
  useDocumentTitle('Programs');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const { data, meta, loading, error, reload } = useFetch(() => programService.list({ page, per_page: 9, search: query }), [page, query]);

  return (
    <>
      <PageHeader eyebrow="Our programs" title="Long-term work for lasting change" subtitle="Each programme is designed with the communities it serves and reported openly to our supporters." />
      <section className="section pt-4">
        <div className="container-page">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              setQuery(search.trim());
            }}
            className="mx-auto mb-12 flex max-w-xl gap-3"
            role="search"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search programs" className="input pl-11" aria-label="Search programs" />
            </div>
            <button className="rounded-xl bg-navy px-5 font-semibold text-white">Search</button>
          </form>
          {loading ? (
            <CardSkeleton count={6} />
          ) : error ? (
            <ErrorState error={error} onRetry={reload} />
          ) : !data?.length ? (
            <EmptyState title="No programs found" message={query ? 'Try a different search term.' : 'Programs will appear here once published.'} />
          ) : (
            <>
              <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {data.map((p, i) => (
                  <Reveal key={p.id} delay={(i % 3) * 0.06}>
                    <ProgramCard program={p} index={i} />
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
