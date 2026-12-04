import { useCallback, useEffect, useState } from 'react';
import { Check, RefreshCw, X } from 'lucide-react';
import Page from '../../components/common/Page';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import { orgApprovalService } from '../../services/orgApprovalService';
import { formatMoney } from '../../utils/format';

function formatDateTime(value) {
  return value ? new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—';
}

const STATUS_STYLES = {
  pending_admin_approval: 'bg-amber-100 text-amber-800',
  approved_demo: 'bg-emerald-100 text-emerald-800',
  rejected_demo: 'bg-red-100 text-red-700',
};

const STATUS_LABELS = {
  pending_admin_approval: 'Pending Admin Approval',
  approved_demo: 'Approved – Demo',
  rejected_demo: 'Rejected – Demo',
};

export default function DemoApprovals() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [processing, setProcessing] = useState(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await orgApprovalService.demoList();
      const payload = response?.data ?? response;
      setRows(Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : []);
    } catch (requestError) {
      setError(requestError.message || 'Failed to load demo donations.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const approve = async (row) => {
    try {
      setProcessing(true);
      setError('');
      await orgApprovalService.demoApprove(row.id);
      await load();
    } catch (requestError) {
      setError(requestError.message || 'Failed to approve donation.');
    } finally {
      setProcessing(false);
    }
  };

  const reject = async () => {
    try {
      setProcessing(true);
      setError('');
      await orgApprovalService.demoReject(rejectTarget.id, rejectReason.trim());
      setRejectTarget(null);
      setRejectReason('');
      await load();
    } catch (requestError) {
      setError(requestError.message || 'Failed to reject donation.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Page
      title="Demo Donation Approvals"
      subtitle="Corporate demo donations submitted for admin review. No real payments are processed."
      actions={<Button variant="secondary" onClick={load} disabled={loading}><RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />Refresh</Button>}
    >
      {error && <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <div className="overflow-x-auto rounded-card border border-navy-100 bg-white shadow-card">
        <table className="min-w-full divide-y divide-navy-100 text-sm">
          <thead className="bg-navy-50/60 text-left text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-3">Demo Donation</th>
              <th className="px-4 py-3">Organization</th>
              <th className="px-4 py-3">Contact</th>
              <th className="px-4 py-3">Campaign</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Card</th>
              <th className="px-4 py-3">Txn ID</th>
              <th className="px-4 py-3">Submitted</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-100">
            {loading ? (
              <tr><td colSpan={10} className="px-4 py-10 text-center text-muted">Loading…</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={10} className="px-4 py-10 text-center text-muted">No demo donations submitted yet.</td></tr>
            ) : rows.map((row) => (
              <tr key={row.id} className="align-top hover:bg-sky/40">
                <td className="px-4 py-3 font-mono text-xs font-semibold text-ink">{row.demo_donation_id}<div className="mt-1 text-[10px] font-normal uppercase text-muted">DEMO</div></td>
                <td className="px-4 py-3">
                  <div className="font-semibold text-ink">{row.org_name}</div>
                  {row.reg_number && <div className="text-xs text-muted">Reg: {row.reg_number}</div>}
                  <div className="mt-1 max-w-[220px] text-xs text-muted">
                    {[row.address_line1, row.address_line2, row.city, row.state_province, row.postal_code, row.country].filter(Boolean).join(', ') || '—'}
                  </div>
                </td>
                <td className="px-4 py-3 text-xs">
                  <div className="text-ink">{row.contact_name || '—'}</div>
                  <div className="text-muted">{row.email}</div>
                  <div className="text-muted">{row.phone || '—'}</div>
                </td>
                <td className="px-4 py-3 text-xs text-ink">{row.campaign_title || '—'}</td>
                <td className="px-4 py-3 font-semibold text-ink">{formatMoney(row.amount, row.currency)}</td>
                <td className="px-4 py-3 text-xs capitalize text-ink">{row.card_brand || '—'}</td>
                <td className="px-4 py-3 font-mono text-xs text-muted">{row.demo_txn_id}</td>
                <td className="px-4 py-3 text-xs text-muted">{formatDateTime(row.created_at)}</td>
                <td className="px-4 py-3">
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${STATUS_STYLES[row.status] || 'bg-navy-100 text-navy-700'}`}>
                    {STATUS_LABELS[row.status] || row.status}
                  </span>
                  {row.rejection_reason && <div className="mt-1 max-w-[180px] text-[11px] text-red-600">{row.rejection_reason}</div>}
                </td>
                <td className="px-4 py-3 text-right">
                  {row.status === 'pending_admin_approval' ? (
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="primary" onClick={() => approve(row)} disabled={processing}><Check className="mr-1 h-3.5 w-3.5" />Approve</Button>
                      <Button size="sm" variant="danger" onClick={() => { setRejectTarget(row); setRejectReason(''); }} disabled={processing}><X className="mr-1 h-3.5 w-3.5" />Reject</Button>
                    </div>
                  ) : (
                    <span className="text-xs text-muted">{row.reviewed_at ? `Reviewed ${formatDateTime(row.reviewed_at)}` : '—'}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={!!rejectTarget} onClose={() => setRejectTarget(null)} title={`Reject demo donation ${rejectTarget?.demo_donation_id || ''}`}>
        <div className="space-y-4 p-6">
          <p className="text-sm text-muted">This marks the demo donation as rejected. No refund is processed — this is a demonstration only.</p>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-ink">Rejection reason (optional)</label>
            <textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} rows={3} className="w-full rounded-xl border border-navy-200 px-3 py-2 text-sm outline-none focus:border-navy-400" placeholder="Reason shown to the donor…" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRejectTarget(null)}>Cancel</Button>
            <Button variant="danger" onClick={reject} disabled={processing}>{processing ? 'Rejecting…' : 'Reject donation'}</Button>
          </div>
        </div>
      </Modal>
    </Page>
  );
}
