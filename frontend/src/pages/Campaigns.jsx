import { useState } from 'react';
import { Search } from 'lucide-react';
import { PageHeader, Reveal } from '../components/common/Section';
import CampaignCard from '../components/campaigns/CampaignCard';
import { CardSkeleton } from '../components/common/Loader';
import { EmptyState, ErrorState } from '../components/common/States';
import Pagination from '../components/common/Pagination';
import Button from '../components/common/Button';
import useFetch from '../hooks/useFetch';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { campaignService } from '../services/campaignService';

export default function Campaigns() {
  useDocumentTitle('Campaigns');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const { data, meta, loading, error, reload } = useFetch(
    () => campaignService.list({ page, per_page: 9, search: query || undefined }),
    [page, query],
  );

  return (
    <>
      <PageHeader eyebrow="Campaigns" title="Choose a cause. See the difference." subtitle="Campaign totals are calculated from donations verified by our payment provider." />
      <section className="section pt-4">
        <div className="container-page">
          <div className="mb-10 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-end">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setPage(1);
                setQuery(search.trim());
              }}
              className="relative"
              role="search"
            >
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search campaigns" className="input pl-11 sm:w-64" aria-label="Search campaigns" />
            </form>
          </div>
          {loading ? (
            <CardSkeleton count={6} />
          ) : error ? (
            <ErrorState error={error} onRetry={reload} />
          ) : !data?.length ? (
            <EmptyState title="No campaigns match" message="Try another cause or give to the general fund." action={<Button to="/donate">Donate to the general fund</Button>} />
          ) : (
            <>
              <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {data.map((c, i) => (
                  <Reveal key={c.id} delay={(i % 3) * 0.06}>
                    <CampaignCard campaign={c} />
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
