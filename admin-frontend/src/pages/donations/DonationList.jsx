import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Download, FilterX } from 'lucide-react';
import Page from '../../components/common/Page';
import Button from '../../components/common/Button';
import DataTable from '../../components/common/DataTable';
import Pagination from '../../components/common/Pagination';
import SearchBar from '../../components/common/SearchBar';
import StatusBadge from '../../components/common/StatusBadge';
import useFetch from '../../hooks/useFetch';
import { donationService } from '../../services/donationService';
import { campaignService } from '../../services/campaignService';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { formatDate, formatMoney, formatNumber } from '../../utils/format';
import { countryName } from '../../utils/countries';

export const STATUSES = ['pending', 'processing', 'successful', 'failed', 'cancelled', 'refunded', 'partially_refunded'];
const EMPTY = { status: 'all', from: '', to: '', campaign_id: '', frequency: '', search: '' };
const TABS = [
  ['all', 'All'],
  ['successful', 'Verified successful'],
  ['pending', 'Pending'],
  ['processing', 'At checkout'],
  ['failed', 'Failed'],
  ['cancelled', 'Cancelled'],
  ['refunded', 'Refunded'],
];

export default function DonationList() {
  const navigate = useNavigate();
  const notify = useToast();
  const { can } = useAuth();
  const [params] = useSearchParams();
  const [filters, setFilters] = useState(() => ({ ...EMPTY, status: params.get('status') || 'all' }));
  const [page, setPage] = useState(1);
  const [resetKey, setResetKey] = useState(0);
  const [exporting, setExporting] = useState(false);

  const query = Object.fromEntries(Object.entries(filters).filter(([, v]) => v && v !== 'all'));
  const list = useFetch(() => donationService.list({ ...query, page, per_page: 20 }), [JSON.stringify(query), page]);
  const campaigns = useFetch(() => (can('content') ? campaignService.list({ per_page: 100 }) : Promise.resolve({ data: [] })), []);

  const update = (k, v) => {
    setFilters((f) => ({ ...f, [k]: v }));
    setPage(1);
  };

  const exportCsv = async () => {
    setExporting(true);
    try {
      await donationService.exportCsv(query);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setExporting(false);
    }
  };

  const columns = [
    {
      key: 'reference',
      header: 'Reference',
      render: (d) => (
        <>
          <span className="block font-semibold text-royal">#{d.id} · {d.reference}</span>
          <span className="block text-xs text-muted">Txn: {d.gateway_transaction_id || '—'}</span>
          <span className="text-xs text-muted">{d.receipt_number || 'No receipt'}{d.gateway_mode === 'sandbox' ? ' · sandbox' : ''}</span>
        </>
      ),
    },
    {
      key: 'donor',
      header: 'Donor',
      render: (d) => (
        <>
          <span className="block font-medium">{d.first_name} {d.last_name}{d.is_anonymous && <span className="ml-1.5 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600">Anonymous</span>}</span>
          <span className="block text-xs text-muted">{d.email}{d.phone ? ` · ${d.phone}` : ''}</span>
          <span className="text-xs text-muted">{countryName(d.country)}</span>
        </>
      ),
    },
    { key: 'supporting', header: 'Supporting', render: (d) => d.campaign_title || d.category_name || 'General Fund' },
    {
      key: 'amount',
      header: 'Amount',
      className: 'text-right whitespace-nowrap',
      render: (d) => (
        <>
          <span className="block font-semibold tabular-nums">{formatMoney(d.amount, d.currency)}</span>
          <span className="text-xs text-muted">{d.frequency === 'monthly' ? 'Monthly' : 'One-time'}</span>
        </>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (d) => (
        <>
          <StatusBadge status={d.status} />
          <span className="mt-1 block text-xs capitalize text-muted">{d.gateway === 'stripe' ? 'Online card payment' : d.gateway.replace('_', ' ')}{d.payment_method ? ` · ${d.payment_method}` : ''}</span>
        </>
      ),
    },
    { key: 'created_at', header: 'Date', className: 'whitespace-nowrap', render: (d) => formatDate(d.paid_at || d.created_at) },
  ];

  return (
    <Page title="Donations" subtitle="Every donation attempt with its provider-verified status." actions={<Button variant="secondary" icon={Download} onClick={exportCsv} loading={exporting}>Export CSV</Button>}>
      {list.meta && (
        <div className="mb-4 flex flex-wrap gap-3">
          <span className="card px-4 py-2 text-sm">Matching records: <b>{formatNumber(list.meta.total)}</b></span>
          <span className="card px-4 py-2 text-sm">Verified net in selection: <b>{formatMoney(list.meta.verified_total, list.meta.base_currency)}</b> ({list.meta.verified_count})</span>
        </div>
      )}
      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Payment status">
        {TABS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={filters.status === value}
            onClick={() => update('status', value)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${filters.status === value ? 'bg-navy text-white' : 'bg-white text-navy ring-1 ring-navy-200/80 hover:bg-sky'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="card overflow-hidden">
        <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
          <SearchBar key={resetKey} value={filters.search} onChange={(v) => update('search', v)} placeholder="Reference, name or email" className="sm:col-span-2" />
          <select className="input" value={filters.status} onChange={(e) => update('status', e.target.value)} aria-label="Status">
            <option value="all">All statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <select className="input" value={filters.frequency} onChange={(e) => update('frequency', e.target.value)} aria-label="Frequency">
            <option value="">Any frequency</option>
            <option value="one_time">One-time</option>
            <option value="monthly">Monthly</option>
          </select>
          <input type="date" className="input" value={filters.from} onChange={(e) => update('from', e.target.value)} aria-label="From date" title="From date" />
          <input type="date" className="input" value={filters.to} onChange={(e) => update('to', e.target.value)} aria-label="To date" title="To date" />
          {campaigns.data?.length > 0 && (
            <select className="input sm:col-span-2 lg:col-span-3" value={filters.campaign_id} onChange={(e) => update('campaign_id', e.target.value)} aria-label="Campaign">
              <option value="">All campaigns</option>
              {campaigns.data.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          )}
          <Button variant="ghost" icon={FilterX} onClick={() => { setFilters(EMPTY); setPage(1); setResetKey((k) => k + 1); }}>Clear filters</Button>
        </div>
        <DataTable columns={columns} rows={list.data} loading={list.loading} error={list.error} onRetry={list.reload} onRowClick={(d) => navigate(`/admin/donations/${d.id}`)} emptyMessage="No donations match your filters." />
        <Pagination meta={list.meta} onChange={setPage} />
      </div>
    </Page>
  );
}
