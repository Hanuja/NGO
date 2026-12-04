import { useState } from 'react';
import { FileSpreadsheet, FileText } from 'lucide-react';
import Page from '../../components/common/Page';
import Button from '../../components/common/Button';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import { MonthlyChart } from '../../components/dashboard/Charts';
import useFetch from '../../hooks/useFetch';
import { reportService } from '../../services/reportService';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatMoney, formatNumber } from '../../utils/format';
import { STATUSES } from '../donations/DonationList';

const TABS = [['donations', 'Donations'], ['campaigns', 'Campaigns'], ['monthly', 'Monthly']];

function ExportButtons({ type, params }) {
  const notify = useToast();
  const [busy, setBusy] = useState('');
  const run = async (format) => {
    setBusy(format);
    try {
      await reportService.export(type, params, format);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy('');
    }
  };
  return (
    <div className="flex gap-2">
      <Button variant="secondary" icon={FileSpreadsheet} loading={busy === 'csv'} onClick={() => run('csv')}>CSV</Button>
      <Button icon={FileText} loading={busy === 'pdf'} onClick={() => run('pdf')}>PDF</Button>
    </div>
  );
}

function DonationReport() {
  const [filters, setFilters] = useState({ from: '', to: '', status: '' });
  const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
  const report = useFetch(() => reportService.donations(params), [JSON.stringify(params)]);
  const s = report.data?.summary;

  const columns = [
    { key: 'date', header: 'Date', render: (r) => formatDate(r.date) },
    { key: 'reference', header: 'Reference' },
    { key: 'donor', header: 'Donor', render: (r) => `${r.first_name} ${r.last_name}` },
    { key: 'supporting', header: 'Supporting' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    { key: 'amount', header: 'Amount', className: 'text-right', render: (r) => formatMoney(r.amount, r.currency) },
  ];

  return (
    <>
      <div className="card mb-4 flex flex-col gap-3 p-4 lg:flex-row lg:items-end">
        <label className="flex-1"><span className="label">From</span><input type="date" className="input" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} /></label>
        <label className="flex-1"><span className="label">To</span><input type="date" className="input" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} /></label>
        <label className="flex-1"><span className="label">Status</span>
          <select className="input" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
            <option value="">Verified only</option>
            <option value="all">All statuses</option>
            {STATUSES.map((st) => <option key={st} value={st}>{st.replace('_', ' ')}</option>)}
          </select>
        </label>
        <ExportButtons type="donations" params={params} />
      </div>
      {s && (
        <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ['Records', formatNumber(s.donations)],
            ['Unique donors', formatNumber(s.donors)],
            [`Net verified total (${s.base_currency})`, formatMoney(s.net_total, s.base_currency)],
            [`Average verified gift (${s.base_currency})`, formatMoney(s.average, s.base_currency)],
          ].map(([k, v]) => (
            <div key={k} className="card p-5"><p className="text-sm text-muted">{k}</p><p className="mt-1 text-2xl font-bold">{v}</p></div>
          ))}
        </div>
      )}
      {s?.by_currency?.length > 0 && (
        <div className="card mb-4 flex flex-wrap items-center gap-3 p-4 text-sm">
          <span className="font-semibold">Net by original currency:</span>
          {s.by_currency.map((c) => <span key={c.currency} className="rounded-full bg-sky px-3 py-1 font-medium">{formatMoney(c.total, c.currency)} <span className="text-muted">({c.count})</span></span>)}
        </div>
      )}
      <div className="card overflow-hidden">
        <DataTable columns={columns} rows={report.data?.rows} rowKey="reference" loading={report.loading} error={report.error} onRetry={report.reload} emptyMessage="No donations match this report." />
        {s && s.donations > 500 && <p className="border-t border-navy-100 px-5 py-3 text-xs text-muted">Preview shows the first 500 rows. Export CSV or PDF for the full report.</p>}
      </div>
    </>
  );
}

function CampaignReport() {
  const report = useFetch(() => reportService.campaigns(), []);
  const base = report.meta?.base_currency || 'USD';
  const columns = [
    { key: 'title', header: 'Campaign', render: (r) => <span className="font-semibold">{r.title}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    { key: 'goal_amount', header: 'Goal', className: 'text-right', render: (r) => (Number(r.goal_amount) > 0 ? formatMoney(r.goal_amount, r.currency) : 'Open') },
    { key: 'raised', header: `Raised (${base})`, className: 'text-right', render: (r) => formatMoney(r.raised, base) },
    { key: 'progress', header: 'Progress', className: 'text-right', render: (r) => (r.progress == null ? '—' : `${r.progress}%`) },
    { key: 'donation_count', header: 'Gifts', className: 'text-right' },
    { key: 'donor_count', header: 'Donors', className: 'text-right' },
  ];
  return (
    <>
      <div className="mb-4 flex justify-end"><ExportButtons type="campaigns" params={{}} /></div>
      <div className="card overflow-hidden"><DataTable columns={columns} rows={report.data} loading={report.loading} error={report.error} onRetry={report.reload} /></div>
    </>
  );
}

function MonthlyReport() {
  const current = new Date().getFullYear();
  const [year, setYear] = useState('');
  const params = year ? { year } : { months: 12 };
  const report = useFetch(() => reportService.monthly(params), [year]);
  const base = report.meta?.base_currency || 'USD';
  const columns = [
    { key: 'label', header: 'Month', render: (r) => <span className="font-semibold">{r.label}</span> },
    { key: 'total', header: `Net verified (${base})`, className: 'text-right', render: (r) => formatMoney(r.total, base) },
    { key: 'count', header: 'Donations', className: 'text-right' },
    { key: 'donors', header: 'Donors', className: 'text-right' },
  ];
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <select className="input w-52" value={year} onChange={(e) => setYear(e.target.value)} aria-label="Period">
          <option value="">Last 12 months</option>
          {[0, 1, 2, 3].map((i) => <option key={i} value={current - i}>{current - i}</option>)}
        </select>
        <ExportButtons type="monthly" params={params} />
      </div>
      {report.data && <MonthlyChart data={report.data} currency={base} className="mb-4" />}
      <div className="card overflow-hidden"><DataTable columns={columns} rows={report.data} rowKey="month" loading={report.loading} error={report.error} onRetry={report.reload} /></div>
    </>
  );
}

export default function Reports() {
  const [tab, setTab] = useState('donations');
  return (
    <Page title="Reports" subtitle="Financial and campaign reporting with CSV and PDF export.">
      <div className="mb-4 flex gap-2" role="tablist">
        {TABS.map(([key, label]) => (
          <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`rounded-xl px-4 py-2 text-sm font-semibold ${tab === key ? 'bg-navy text-white' : 'text-navy hover:bg-white'}`}>{label}</button>
        ))}
      </div>
      {tab === 'donations' && <DonationReport />}
      {tab === 'campaigns' && <CampaignReport />}
      {tab === 'monthly' && <MonthlyReport />}
    </Page>
  );
}
