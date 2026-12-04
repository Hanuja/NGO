import { useCallback, useEffect, useState } from 'react';
import { Building2, Check, Clock, Eye, X, AlertTriangle, RefreshCw } from 'lucide-react';
import Page from '../../components/common/Page';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';
import Pagination from '../../components/common/Pagination';
import { orgApprovalService } from '../../services/orgApprovalService';

const TABS = [
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'all', label: 'All' },
];

function formatCountdown(seconds) {
  if (seconds <= 0) return 'Overdue';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h >= 24) return `${Math.floor(h / 24)}d ${h % 24}h left`;
  if (h > 0) return `${h}h ${m}m left`;
  return `${m}m left`;
}

function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

export default function OrganizationApprovals() {
  const [data, setData] = useState({ data: [], pagination: {}, stats: {} });
  const [status, setStatus] = useState('pending');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await orgApprovalService.list({ status, page, per_page: 15 });
      setData(res.data || { data: [], pagination: {}, stats: {} });
    } catch (e) {
      setError(e.message || 'Failed to load applications.');
    } finally {
      setLoading(false);
    }
  }, [status, page]);

  useEffect(() => { load(); }, [load]);

  const openDetail = async (id) => {
    try {
      setDetailLoading(true);
      const res = await orgApprovalService.detail(id);
      setDetail(res.data);
    } catch (e) {
      setError(e.message);
    } finally {
      setDetailLoading(false);
    }
  };

  const approve = async (id) => {
    try {
      setProcessing(true);
      await orgApprovalService.approve(id);
      setDetail(null);
      setRejectTarget(null);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setProcessing(false);
    }
  };

  const reject = async () => {
    if (!rejectReason.trim()) {
      setError('Please enter a rejection reason.');
      return;
    }
    try {
      setProcessing(true);
      await orgApprovalService.reject(rejectTarget.id, rejectReason.trim());
      setRejectTarget(null);
      setRejectReason('');
      setDetail(null);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setProcessing(false);
    }
  };

  const stats = data.stats || {};
  const rows = data.data || [];

  return (
    <Page
      title="Organization Approvals"
      subtitle="Review organization donor applications. Payment stays locked until approval (24-hour SLA)."
      actions={
        <Button variant="secondary" onClick={load} disabled={loading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      }
    >
      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</div>
      )}

      {/* Stats */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Pending', value: stats.pending ?? 0, icon: Clock, tone: 'text-amber-600 bg-amber-50' },
          { label: 'Overdue', value: stats.overdue ?? 0, icon: AlertTriangle, tone: 'text-red-600 bg-red-50' },
          { label: 'Approved', value: stats.approved ?? 0, icon: Check, tone: 'text-green-600 bg-green-50' },
          { label: 'Rejected', value: stats.rejected ?? 0, icon: X, tone: 'text-slate-600 bg-slate-100' },
        ].map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="card flex items-center gap-3 p-4">
            <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}><Icon className="h-5 w-5" /></span>
            <div>
              <p className="text-2xl font-bold leading-none">{value}</p>
              <p className="mt-1 text-xs text-muted">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => { setStatus(t.key); setPage(1); }}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${status === t.key ? 'bg-navy text-white' : 'bg-navy-50 text-navy hover:bg-navy-100'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr className="border-b border-navy-100 bg-navy-50/60 text-left text-xs font-semibold uppercase tracking-wide text-muted">
                <th className="px-4 py-3">Organization</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Application</th>
                <th className="px-4 py-3">Submitted</th>
                <th className="px-4 py-3">Review deadline</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-muted">Loading applications…</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-muted">No applications found.</td></tr>
              ) : rows.map((row) => (
                <tr key={row.id} className="border-b border-navy-100/70 last:border-0 hover:bg-navy-50/40">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy"><Building2 className="h-4 w-4" /></span>
                      <div>
                        <p className="font-semibold text-ink">{row.organization_name}</p>
                        <p className="text-xs text-muted">{row.registration_number || 'No reg. number'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{row.contact_name}</p>
                    <p className="text-xs text-muted">{row.email}</p>
                    <p className="text-xs text-muted">{row.phone}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-mono text-xs font-semibold">{row.application_ref}</p>
                    <p className="text-xs text-muted">{row.city}, {row.country}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted">{formatDateTime(row.submitted_at)}</td>
                  <td className="px-4 py-3">
                    {row.status === 'pending' ? (
                      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${row.review_overdue ? 'text-red-600' : row.seconds_remaining < 7200 ? 'text-amber-600' : 'text-muted'}`}>
                        <Clock className="h-3.5 w-3.5" />
                        {row.review_overdue ? 'Overdue' : formatCountdown(row.seconds_remaining)}
                      </span>
                    ) : (
                      <span className="text-xs text-muted">{formatDateTime(row.reviewed_at)}</span>
                    )}
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={row.status} /></td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => openDetail(row.id)} className="rounded-lg border border-navy-100 p-2 text-muted hover:bg-navy-50 hover:text-navy" title="View details"><Eye className="h-4 w-4" /></button>
                      {row.status === 'pending' && (
                        <>
                          <button onClick={() => approve(row.id)} disabled={processing} className="rounded-lg bg-care-green/10 p-2 text-[#2E7D32] hover:bg-care-green/20 disabled:opacity-50" title="Approve"><Check className="h-4 w-4" /></button>
                          <button onClick={() => { setRejectTarget(row); setRejectReason(''); }} className="rounded-lg bg-care-red/10 p-2 text-[#C62828] hover:bg-care-red/20" title="Reject"><X className="h-4 w-4" /></button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} pages={data.pagination?.pages || 1} onChange={setPage} />
      </div>

      {/* Detail modal */}
      <Modal open={!!detail || detailLoading} onClose={() => setDetail(null)} title={detail ? detail.organization_name : 'Application details'} maxWidth="max-w-2xl">
        {detailLoading || !detail ? (
          <p className="py-8 text-center text-muted">Loading…</p>
        ) : (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-2 gap-3">
              {[
                ['Application ref', detail.application_ref],
                ['Status', detail.status],
                ['Registration no.', detail.registration_number || '—'],
                ['Contact person', detail.contact_name],
                ['Email', detail.email],
                ['Phone', detail.phone],
                ['Address', [detail.address_line1, detail.address_line2, detail.city, detail.state_province, detail.postal_code, detail.country].filter(Boolean).join(', ')],
                ['Submitted', formatDateTime(detail.submitted_at)],
                ['Review deadline', formatDateTime(detail.review_due_at)],
                ['Reviewed by', detail.reviewer_name || '—'],
                ['Reviewed at', formatDateTime(detail.reviewed_at)],
                ['Approved at', formatDateTime(detail.approved_at)],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-navy-50/60 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">{k}</p>
                  <p className="mt-1 font-medium text-ink">{v}</p>
                </div>
              ))}
            </div>

            {detail.rejection_reason && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3">
                <p className="text-xs font-semibold uppercase text-red-600">Rejection reason</p>
                <p className="mt-1 text-red-700">{detail.rejection_reason}</p>
              </div>
            )}

            {detail.documents?.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Documents ({detail.documents.length})</p>
                <ul className="space-y-1">
                  {detail.documents.map((doc, i) => (
                    <li key={i} className="rounded-lg border border-navy-100 px-3 py-2 font-mono text-xs">{doc}</li>
                  ))}
                </ul>
              </div>
            )}

            {detail.notifications?.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Notification history</p>
                <ul className="space-y-1">
                  {detail.notifications.map((n) => (
                    <li key={n.id} className="flex items-center justify-between rounded-lg border border-navy-100 px-3 py-2 text-xs">
                      <span>{n.title} <span className="text-muted">— {n.message}</span></span>
                      <span className="text-muted">{formatDateTime(n.created_at)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {detail.status === 'pending' && (
              <div className="flex flex-wrap justify-end gap-2 border-t border-navy-100 pt-4">
                <Button variant="secondary" onClick={() => { setRejectTarget(detail); setRejectReason(''); }}>Reject</Button>
                <Button onClick={() => approve(detail.id)} disabled={processing}>{processing ? 'Processing…' : 'Approve & Enable Payment'}</Button>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Reject modal */}
      <Modal open={!!rejectTarget} onClose={() => setRejectTarget(null)} title={`Reject ${rejectTarget?.organization_name || 'application'}`}>
        <div className="space-y-4">
          <p className="text-sm text-muted">Payment will remain locked for this organization. The applicant will be notified with your reason.</p>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-ink">Rejection reason (optional)</label>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={4}
              maxLength={1000}
              placeholder="e.g. Registration number could not be verified."
              className="w-full rounded-xl border border-navy-100 px-4 py-3 text-sm outline-none focus:border-royal focus:ring-4 focus:ring-royal/10"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRejectTarget(null)}>Cancel</Button>
            <Button variant="danger" onClick={reject} disabled={processing}>{processing ? 'Rejecting…' : 'Reject Application'}</Button>
          </div>
        </div>
      </Modal>
    </Page>
  );
}
