import { Link } from 'react-router-dom';
import { CalendarDays, Clock, HandCoins, Megaphone, RefreshCw, UserRound, Users } from 'lucide-react';
import Page from '../components/common/Page';
import Button from '../components/common/Button';
import Reveal from '../components/common/Reveal';
import DataTable from '../components/common/DataTable';
import StatusBadge from '../components/common/StatusBadge';
import StatCard from '../components/dashboard/StatCard';
import { CampaignChart, CountryChart, MonthlyChart, StatusChart } from '../components/dashboard/Charts';
import useFetch from '../hooks/useFetch';
import { dashboardService } from '../services/dashboardService';
import { useAuth } from '../context/AuthContext';
import { formatDate, formatMoney, formatNumber } from '../utils/format';
import { countryName } from '../utils/countries';

export default function Dashboard() {
  const { can } = useAuth();
  const stats = useFetch(() => dashboardService.statistics(), []);
  const charts = useFetch(() => dashboardService.charts(), []);
  const recent = useFetch(() => dashboardService.recent(8), []);
  const s = stats.data;
  const base = s?.base_currency || 'USD';
  const v = (x) => (s ? x : '…');

  const reload = () => {
    stats.reload();
    charts.reload();
    recent.reload();
  };

  const columns = [
    {
      key: 'reference',
      header: 'Reference',
      render: (r) => (can('donations') ? <Link to={`/admin/donations/${r.id}`} className="font-semibold text-royal hover:underline">{r.reference}</Link> : <span className="font-semibold">{r.reference}</span>),
    },
    {
      key: 'donor',
      header: 'Donor',
      render: (r) => (
        <>
          <span className="block font-medium">{r.first_name} {r.last_name}</span>
          <span className="text-xs text-muted">{countryName(r.country)}{r.is_anonymous ? ' · anonymous' : ''}</span>
        </>
      ),
    },
    { key: 'supporting', header: 'Supporting' },
    { key: 'amount', header: 'Amount', className: 'text-right', render: (r) => <span className="font-semibold tabular-nums">{formatMoney(r.amount, r.currency)}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    { key: 'created_at', header: 'Date', render: (r) => formatDate(r.created_at) },
  ];

  return (
    <Page title="Dashboard" subtitle="Live figures from the PostgreSQL database. Totals include provider-verified payments only." actions={<Button variant="secondary" icon={RefreshCw} onClick={reload}>Refresh</Button>}>
      {stats.error && (
        <div className="mb-5 rounded-xl bg-care-red/10 px-4 py-3 text-sm text-care-red" role="alert">{stats.error.message}</div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Reveal className="h-full" delay={0}><StatCard icon={HandCoins} label="Total verified donations" value={v(formatMoney(s?.total_verified_donations, base))} hint={s && `${formatNumber(s.verified_donation_count)} verified payments, net of refunds`} to={can('donations') ? '/admin/donations' : undefined} /></Reveal>
        <Reveal className="h-full" delay={0.06}><StatCard icon={UserRound} tone="bg-royal/10 text-royal" label="Total donors" value={v(formatNumber(s?.total_donors))} hint={s && `${formatNumber(s.active_recurring)} active monthly gifts`} /></Reveal>
        <Reveal className="h-full" delay={0.12}><StatCard icon={CalendarDays} tone="bg-care-green/10 text-care-green" label="Monthly donations" value={v(formatMoney(s?.monthly_donations, base))} hint={s && `Last month: ${formatMoney(s.last_month_donations, base)}`} /></Reveal>
        <Reveal className="h-full" delay={0.18}><StatCard icon={Megaphone} tone="bg-care-orange/10 text-care-orange" label="Active campaigns" value={v(formatNumber(s?.active_campaigns))} to={can('content') ? '/admin/campaigns' : undefined} /></Reveal>
        <Reveal className="h-full" delay={0.24}><StatCard icon={Users} tone="bg-care-lime/15 text-care-green" label="Total volunteers" value={v(formatNumber(s?.total_volunteers))} hint={s && `${formatNumber(s.pending_volunteers)} awaiting review · ${formatNumber(s.new_messages)} new messages`} to={can('people') ? '/admin/volunteers' : undefined} /></Reveal>
        <Reveal className="h-full" delay={0.3}><StatCard icon={Clock} tone="bg-care-red/10 text-care-red" label="Pending payments" value={v(formatNumber(s?.pending_payments))} hint={s && `${formatNumber(s.failed_payments)} failed · ${formatNumber(s.refunds)} refunded`} to={can('donations') ? '/admin/donations?status=processing' : undefined} /></Reveal>
      </div>

      {charts.error ? (
        <div className="card mt-6 p-8 text-center text-sm text-muted">{charts.error.message}</div>
      ) : charts.data ? (
        <Reveal className="mt-6">
          <div className="grid gap-6 xl:grid-cols-2">
            <MonthlyChart data={charts.data.monthly} currency={charts.data.base_currency} className="xl:col-span-2" />
            <CampaignChart data={charts.data.campaigns} currency={charts.data.base_currency} />
            <CountryChart data={charts.data.countries} currency={charts.data.base_currency} />
            <StatusChart data={charts.data.statuses} currency={charts.data.base_currency} className="xl:col-span-2" />
          </div>
        </Reveal>
      ) : (
        <div className="card mt-6 h-72 animate-pulse" />
      )}

      <Reveal className="mt-6">
      <section className="card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4">
          <h2 className="font-sans text-base font-semibold">Recent donations</h2>
          {can('donations') && <Link to="/admin/donations" className="text-sm font-semibold text-royal hover:underline">View all</Link>}
        </div>
        <DataTable columns={columns} rows={recent.data} loading={recent.loading} error={recent.error} onRetry={recent.reload} emptyMessage="No donations yet." />
      </section>
      </Reveal>
    </Page>
  );
}
