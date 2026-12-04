import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive, BadgeCheck, CheckCircle2, CircleDashed, Flag, Megaphone, Pause, Pencil, Play, Plus, RotateCcw, Star, Target, Trash2, Wallet,
} from 'lucide-react';
import Page from '../../components/common/Page';
import Button from '../../components/common/Button';
import DataTable from '../../components/common/DataTable';
import Pagination from '../../components/common/Pagination';
import SearchBar from '../../components/common/SearchBar';
import StatusBadge from '../../components/common/StatusBadge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import StatCard from '../../components/dashboard/StatCard';
import useFetch from '../../hooks/useFetch';
import { campaignService } from '../../services/campaignService';
import { categoryService } from '../../services/crudService';
import { dashboardService } from '../../services/dashboardService';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { formatDate, formatMoney, formatNumber } from '../../utils/format';

/** Campaign dashboard: every figure comes from PostgreSQL via /dashboard/campaigns. */
function CampaignDashboard({ stats, recent }) {
  const s = stats.data;
  const money = (v, cur = 'LKR') => formatMoney(v || 0, cur, { compact: Number(v) >= 1000000 });
  const others = (map) => Object.entries(map || {}).filter(([cur]) => cur !== 'LKR').map(([cur, v]) => money(v, cur)).join(' · ');

  return (
    <section className="mb-6 space-y-4" aria-label="Campaign dashboard">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Megaphone} label="Total campaigns" value={s ? formatNumber(s.campaigns.total) : '—'} hint={s ? `${s.campaigns.paused} paused · ${s.campaigns.archived} archived` : ''} />
        <StatCard icon={CheckCircle2} label="Active campaigns" value={s ? formatNumber(s.campaigns.active) : '—'} tone="bg-care-green/10 text-[#2E7D32]" />
        <StatCard icon={CircleDashed} label="Draft campaigns" value={s ? formatNumber(s.campaigns.draft) : '—'} tone="bg-slate-100 text-slate-600" />
        <StatCard icon={Flag} label="Completed campaigns" value={s ? formatNumber(s.campaigns.completed) : '—'} tone="bg-violet-100 text-violet-700" />
        <StatCard icon={BadgeCheck} label="Verified donations" value={s ? formatNumber(s.verified_donations) : '—'} hint={s ? `${formatNumber(s.pending_payments)} payments pending` : ''} to="/admin/donations?status=successful" />
        <StatCard icon={Wallet} label="Funds collected (LKR)" value={s ? money(s.funds_collected_lkr) : '—'} hint={s ? others(s.funds_collected) || 'Verified, net of refunds' : ''} tone="bg-care-green/10 text-[#2E7D32]" />
        <StatCard icon={Target} label="Campaign targets (LKR)" value={s ? money(s.campaign_targets_lkr) : '—'} hint={s ? others(s.campaign_targets) || 'All non-archived campaigns' : ''} />
        <div className="card p-5">
          <p className="text-sm text-muted">Recent donations</p>
          {recent.loading ? (
            <p className="mt-3 text-sm text-muted">Loading…</p>
          ) : (recent.data || []).length === 0 ? (
            <p className="mt-3 text-sm text-muted">No donations yet.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {recent.data.slice(0, 4).map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3 text-sm">
                  <Link to={`/admin/donations/${d.id}`} className="min-w-0 truncate hover:text-royal">
                    {d.is_anonymous ? 'Anonymous' : `${d.first_name} ${d.last_name}`}
                    <span className="block truncate text-xs text-muted">{d.supporting || 'General Fund'} · {formatDate(d.paid_at || d.created_at)}</span>
                  </Link>
                  <span className="shrink-0 text-right">
                    <b className="block tabular-nums">{formatMoney(d.amount, d.currency)}</b>
                    <StatusBadge status={d.status} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {stats.error && <p className="text-sm text-care-red">{stats.error.message}</p>}
    </section>
  );
}

export default function CampaignList() {
  const notify = useToast();
  const { can } = useAuth();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [category, setCategory] = useState('');
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(null);
  const showDeleted = status === 'deleted';

  const list = useFetch(
    () => campaignService.list({
      page, per_page: 15, search: search || undefined, category_id: category || undefined,
      ...(showDeleted ? { deleted: 1 } : { status }),
    }),
    [page, search, status, category],
  );
  const categories = useFetch(() => categoryService.list({ per_page: 50 }), []);
  const stats = useFetch(() => (can('dashboard') ? campaignService.dashboard() : Promise.resolve({ data: null })), []);
  const recent = useFetch(() => (can('dashboard') ? dashboardService.recent(4) : Promise.resolve({ data: [] })), []);

  const refresh = () => {
    list.reload();
    stats.reload();
  };

  const act = async (key, fn, message) => {
    setBusy(key);
    try {
      const res = await fn();
      notify(message || res.message);
      refresh();
      return true;
    } catch (err) {
      notify(err.message, 'error');
      return false;
    } finally {
      setBusy(null);
    }
  };

  const setCampaignStatus = (c, next, label) => act(`${c.id}-${next}`, () => campaignService.update(c.id, { status: next }), `“${c.title}” ${label}.`);

  const remove = async () => {
    if (await act('delete', () => campaignService.remove(deleting.id))) setDeleting(null);
  };

  const columns = [
    {
      key: 'title',
      header: 'Campaign',
      render: (c) => (
        <div className="flex items-center gap-3">
          <span className="h-11 w-14 shrink-0 overflow-hidden rounded-lg bg-navy/10">
            {c.image_url && <img src={c.image_url} alt="" className="h-full w-full object-cover" />}
          </span>
          <div className="min-w-0">
            {showDeleted ? (
              <span className="font-semibold">{c.title}</span>
            ) : (
              <Link to={`/admin/campaigns/edit/${c.id}`} className="flex items-center gap-1.5 font-semibold hover:text-royal">
                {c.title} {c.is_featured && <Star className="h-3.5 w-3.5 fill-care-gold text-care-gold" aria-label="Featured" />}
              </Link>
            )}
            <span className="text-xs text-muted">{c.category_name || 'No category'}{c.location ? ` · ${c.location}` : ''}</span>
          </div>
        </div>
      ),
    },
    { key: 'status', header: 'Status', render: (c) => (showDeleted ? <StatusBadge status="archived" /> : <StatusBadge status={c.status} />) },
    {
      key: 'progress',
      header: 'Raised / target',
      render: (c) => (
        <div className="w-48">
          <p className="text-sm">
            <b>{formatMoney(c.raised_amount, c.currency)}</b>
            <span className="text-muted"> / {Number(c.goal_amount) > 0 ? formatMoney(c.goal_amount, c.currency) : 'no target'}</span>
          </p>
          {c.display_percentage != null && (
            <>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-navy-100">
                <div className="h-full rounded-full bg-navy" style={{ width: `${c.display_percentage}%` }} />
              </div>
              <p className="mt-1 text-xs text-muted">{c.percentage}% · {formatMoney(c.remaining_amount, c.currency)} remaining</p>
            </>
          )}
        </div>
      ),
    },
    { key: 'donation_count', header: 'Gifts', className: 'text-right' },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      className: 'text-right whitespace-nowrap',
      render: (c) => (showDeleted ? (
        <Button variant="ghost" size="sm" icon={RotateCcw} loading={busy === `${c.id}-restore`} onClick={() => act(`${c.id}-restore`, () => campaignService.restore(c.id))}>Restore as draft</Button>
      ) : (
        <div className="flex justify-end gap-1">
          {c.status === 'active' && (
            <Button variant="ghost" size="sm" icon={Pause} loading={busy === `${c.id}-paused`} onClick={() => setCampaignStatus(c, 'paused', 'paused')}>Pause</Button>
          )}
          {['paused', 'draft'].includes(c.status) && (
            <Button variant="ghost" size="sm" icon={Play} loading={busy === `${c.id}-active`} onClick={() => setCampaignStatus(c, 'active', c.status === 'draft' ? 'published' : 'activated')}>{c.status === 'draft' ? 'Publish' : 'Activate'}</Button>
          )}
          {['active', 'paused'].includes(c.status) && (
            <Button variant="ghost" size="sm" icon={Flag} loading={busy === `${c.id}-completed`} onClick={() => setCampaignStatus(c, 'completed', 'marked as completed')}>Complete</Button>
          )}
          <Button to={`/admin/campaigns/edit/${c.id}`} variant="ghost" size="sm" icon={Pencil}>Edit</Button>
          <Button variant="dangerGhost" size="sm" icon={Number(c.donation_count) > 0 ? Archive : Trash2} onClick={() => setDeleting(c)} aria-label={`Delete ${c.title}`} />
        </div>
      )),
    },
  ];

  return (
    <Page title="Campaign management" subtitle="Create, publish and track donation campaigns. Published campaigns appear on the website automatically." actions={<Button to="/admin/campaigns/add" icon={Plus}>Create campaign</Button>}>
      {can('dashboard') && <CampaignDashboard stats={stats} recent={recent} />}
      <div className="card overflow-hidden">
        <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <SearchBar value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search title, location or slug" className="sm:col-span-2" />
          <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="input" aria-label="Filter by category">
            <option value="">All categories</option>
            {(categories.data || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input" aria-label="Filter by status">
            <option value="all">All statuses</option>
            <option value="draft">Draft</option>
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="completed">Completed</option>
            <option value="archived">Archived</option>
            <option value="deleted">Deleted (archived with donations)</option>
          </select>
        </div>
        <DataTable columns={columns} rows={list.data} loading={list.loading} error={list.error} onRetry={list.reload} emptyMessage="No campaigns match your filters." />
        <Pagination meta={list.meta} onChange={setPage} />
      </div>
      <ConfirmDialog
        open={!!deleting}
        title={deleting && Number(deleting.donation_count) > 0 ? 'Archive campaign' : 'Delete campaign'}
        confirmLabel={deleting && Number(deleting.donation_count) > 0 ? 'Archive' : 'Delete'}
        message={deleting ? (Number(deleting.donation_count) > 0
          ? `“${deleting.title}” has donation records, so it cannot be permanently deleted. It will be archived and hidden from the website; its donations stay intact and it can be restored later.`
          : `“${deleting.title}” will be permanently deleted if it has no donation records. Otherwise it is archived instead. This cannot be undone.`) : ''}
        loading={busy === 'delete'}
        onConfirm={remove}
        onCancel={() => setDeleting(null)}
      />
    </Page>
  );
}
