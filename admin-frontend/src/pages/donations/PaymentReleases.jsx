import { useCallback, useEffect, useState } from 'react';
import { Check, Clock, RefreshCw, X } from 'lucide-react';
import Page from '../../components/common/Page';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import api from '../../services/api';
import { orgApprovalService } from '../../services/orgApprovalService';
import { formatMoney } from '../../utils/format';

function formatDateTime(value) {
  return value ? new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—';
}

export default function PaymentReleases() {
  const [data, setData] = useState({ data: [], pagination: {} });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [refundTransferReference, setRefundTransferReference] = useState('');
  const [beneficiaryVerified, setBeneficiaryVerified] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [confirmationReference, setConfirmationReference] = useState('');
  const [refundStatementVerified, setRefundStatementVerified] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [tab, setTab] = useState('org');
  const [demoRows, setDemoRows] = useState([]);
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoRejectTarget, setDemoRejectTarget] = useState(null);
  const [demoRejectReason, setDemoRejectReason] = useState('');

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await orgApprovalService.releases({ page, per_page: 15 });
      setData(response.data || { data: [], pagination: {} });
    } catch (requestError) {
      setError(requestError.message || 'Failed to load organization donations.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { load(); }, [load]);

  const approve = async (id) => {
    try {
      setProcessing(true);
      setError('');
      await orgApprovalService.approveRelease(id);
      await load();
    } catch (requestError) {
      setError(requestError.message || 'Failed to approve donation.');
    } finally {
      setProcessing(false);
    }
  };

  const startRefund = async () => {
    try {
      setProcessing(true);
      setError('');
      await orgApprovalService.rejectRelease(rejectTarget.id, {
        reason: rejectReason.trim(),
        refund_transfer_reference: refundTransferReference.trim(),
        beneficiary_verified: beneficiaryVerified,
      });
      setRejectTarget(null);
      setRejectReason('');
      setRefundTransferReference('');
      setBeneficiaryVerified(false);
      await load();
    } catch (requestError) {
      setError(requestError.message || 'Failed to record refund processing.');
    } finally {
      setProcessing(false);
    }
  };

  const confirmRefund = async () => {
    try {
      setProcessing(true);
      setError('');
      await orgApprovalService.confirmRefund(confirmTarget.id, confirmationReference.trim(), refundStatementVerified);
      setConfirmTarget(null);
      setConfirmationReference('');
      setRefundStatementVerified(false);
      await load();
    } catch (requestError) {
      setError(requestError.message || 'Failed to confirm bank refund.');
    } finally {
      setProcessing(false);
    }
  };

  const loadDemo = useCallback(async () => {
    try {
      setDemoLoading(true);
      setError('');
      const response = await orgApprovalService.demoList();
      const payload = response?.data ?? response;
      setDemoRows(Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : []);
    } catch (requestError) {
      setError(requestError.message || 'Failed to load demo donations.');
    } finally {
      setDemoLoading(false);
    }
  }, []);

  useEffect(() => { loadDemo(); }, [loadDemo]);

  const approveDemo = async (row) => {
    try {
      setProcessing(true);
      setError('');
      await orgApprovalService.demoApprove(row.id);
      await loadDemo();
    } catch (requestError) {
      setError(requestError.message || 'Failed to approve demo donation.');
    } finally {
      setProcessing(false);
    }
  };

  const rejectDemo = async () => {
    try {
      setProcessing(true);
      setError('');
      await orgApprovalService.demoReject(demoRejectTarget.id, demoRejectReason.trim());
      setDemoRejectTarget(null);
      setDemoRejectReason('');
      await loadDemo();
    } catch (requestError) {
      setError(requestError.message || 'Failed to reject demo donation.');
    } finally {
      setProcessing(false);
    }
  };

  const downloadReceipt = async (donation) => {
    try {
      setError('');
      const response = await api.get('/admin/receipt-submission-file', {
        params: { id: donation.receipt_submission_id },
        responseType: 'blob',
      });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = donation.receipt_file_name || `receipt-${donation.reference}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (requestError) {
      setError(requestError.message || 'Failed to download the receipt.');
    }
  };

  const rows = data.data || [];
  const pendingCount = rows.filter((item) => item.release_status === 'pending_admin_approval').length;
  const refundCount = rows.filter((item) => item.release_status === 'refund_processing').length;

  return (
    <Page
      title="Organization Donation Approval"
      subtitle="Bank credits must be independently verified first. Approving a donation does not trigger a payout; refunds are manually transferred and confirmed by an administrator."
      actions={<Button variant="secondary" onClick={load} disabled={loading}><RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />Refresh</Button>}
    >
      {error && <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {false && (<>
        <div className="card flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600"><Clock className="h-5 w-5" /></span>
          <div><p className="text-2xl font-bold leading-none">{pendingCount}</p><p className="mt-1 text-xs text-muted">Donations pending approval</p></div>
        </div>
        <div className="card flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600"><Clock className="h-5 w-5" /></span>
          <div><p className="text-2xl font-bold leading-none">{refundCount}</p><p className="mt-1 text-xs text-muted">Manual refunds awaiting confirmation</p></div>
        </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-sm">
            <thead>
              <tr className="border-b border-navy-100 bg-navy-50/60 text-left text-xs font-semibold uppercase tracking-wide text-muted">
                <th className="px-4 py-3">Donation</th>
                <th className="px-4 py-3">Organization / Donor</th>
                <th className="px-4 py-3">Campaign</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Verified bank credit</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-muted">Loading…</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-muted">No organization donations need action.</td></tr>
              ) : rows.map((donation) => (
                <tr key={donation.id} className="border-b border-navy-100/70 last:border-0 hover:bg-navy-50/40">
                  <td className="px-4 py-3">
                    <p className="font-mono text-xs font-semibold">{donation.reference}</p>
                    <p className="text-xs text-muted">{donation.receipt_number || `#${donation.id}`}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{donation.organization_name || donation.donor_name}</p>
                    <p className="text-xs text-muted">{donation.donor_email}</p>
                    <p className="text-xs text-muted">{donation.organization_registration_number ? `Registration: ${donation.organization_registration_number}` : 'Registration not recorded'}</p>
                    <p className="text-xs text-muted">{[donation.donor_address_line1, donation.donor_city, donation.donor_state_province, donation.donor_country].filter(Boolean).join(', ')}</p>
                  </td>
                  <td className="px-4 py-3">{donation.campaign_title || donation.category_name || 'General Fund'}</td>
                  <td className="px-4 py-3 font-semibold">{formatMoney(donation.amount, donation.currency)}</td>
                  <td className="px-4 py-3 text-xs">
                    <p className="font-mono">{donation.verified_bank_reference || '—'}</p>
                    <p className="text-muted">{formatDateTime(donation.bank_verified_at)}</p>
                    <p className="text-muted">Verified by {donation.bank_verified_admin_name || 'admin'}</p>
                    {donation.receipt_submission_id && <button type="button" className="block text-left text-royal underline" onClick={() => downloadReceipt(donation)}>Download receipt</button>}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${donation.release_status === 'refund_processing' ? 'bg-orange-50 text-orange-700' : 'bg-amber-50 text-amber-700'}`}>
                      {donation.release_status === 'refund_processing' ? 'Refund processing' : 'Pending admin approval'}
                    </span>
                    {donation.refund_transfer_reference && <p className="mt-1 text-xs text-muted">Refund ref: {donation.refund_transfer_reference}</p>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      {donation.release_status === 'pending_admin_approval' ? (
                        <>
                          <button type="button" onClick={() => approve(donation.id)} disabled={processing} className="rounded-lg bg-care-green/10 p-2 text-[#2E7D32] hover:bg-care-green/20 disabled:opacity-50" title="Approve donation"><Check className="h-4 w-4" /></button>
                          <button type="button" onClick={() => { setRejectTarget(donation); setRejectReason(''); setRefundTransferReference(''); setBeneficiaryVerified(false); }} disabled={processing} className="rounded-lg bg-care-red/10 p-2 text-[#C62828] hover:bg-care-red/20 disabled:opacity-50" title="Reject and record manual refund"><X className="h-4 w-4" /></button>
                        </>
                      ) : (
                        <Button size="sm" variant="secondary" onClick={() => { setConfirmTarget(donation); setConfirmationReference(''); setRefundStatementVerified(false); }}>Confirm refund</Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} pages={data.pagination?.pages || 1} onChange={setPage} />
        <div className="border-t border-navy-100 bg-navy-50/50 px-4 py-3 text-xs text-muted">Admin action logs include the administrator and timestamps. The app does not initiate or release bank transfers.</div>
      </div>
      </>)}

      {(
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-sm">
              <thead>
                <tr className="border-b border-navy-100 bg-navy-50/60 text-left text-xs font-semibold uppercase tracking-wide text-muted">
                  <th className="px-4 py-3">Demo Donation</th>
                  <th className="px-4 py-3">Organization</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Campaign</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Card</th>
                  <th className="px-4 py-3">Txn ID</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">SMS Notification</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {demoLoading ? (
                  <tr><td colSpan={11} className="px-4 py-10 text-center text-muted">Loading…</td></tr>
                ) : demoRows.length === 0 ? (
                  <tr><td colSpan={11} className="px-4 py-10 text-center text-muted">No demo donations submitted yet.</td></tr>
                ) : demoRows.map((row) => (
                  <tr key={row.id} className="border-b border-navy-100/70 last:border-0 align-top hover:bg-navy-50/40">
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-semibold">{row.demo_donation_id}</p>
                      <p className="mt-1 text-[10px] font-bold uppercase text-muted">DEMO</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{row.org_name}</p>
                      {row.reg_number && <p className="text-xs text-muted">Reg: {row.reg_number}</p>}
                      <p className="mt-1 max-w-[220px] text-xs text-muted">{[row.address_line1, row.address_line2, row.city, row.state_province, row.postal_code, row.country].filter(Boolean).join(', ') || '—'}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="text-ink">{row.contact_name || '—'}</p>
                      <p className="text-muted">{row.email}</p>
                      <p className="text-muted">{row.phone || '—'}</p>
                    </td>
                    <td className="px-4 py-3 text-xs">{row.campaign_title || '—'}</td>
                    <td className="px-4 py-3 font-semibold">{formatMoney(row.amount, row.currency)}</td>
                    <td className="px-4 py-3 text-xs capitalize">{row.card_brand || '—'}</td>
                    <td className="px-4 py-3 font-mono text-xs text-muted">{row.demo_txn_id}</td>
                    <td className="px-4 py-3 text-xs text-muted">{formatDateTime(row.created_at)}</td>
                    <td className="px-4 py-3">
                      {row.sms_message ? (
                        <div className="max-w-[240px]">
                          <p className="rounded-lg bg-navy-50 px-2.5 py-1.5 text-xs text-ink">{row.sms_message}</p>
                          <p className="mt-1 text-[11px] text-muted">{row.sms_mobile || 'No mobile'} · {row.sms_type === 'approved' ? 'Approved' : 'Rejected'}</p>
                          <span className="mt-1 inline-block rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700">Demo SMS – Not Actually Sent</span>
                        </div>
                      ) : (
                        <span className="text-xs text-muted">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${row.status === 'approved_demo' ? 'bg-emerald-50 text-emerald-700' : row.status === 'rejected_demo' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>
                        {row.status === 'approved_demo' ? 'Approved – Demo' : row.status === 'rejected_demo' ? 'Rejected – Demo' : 'Pending Admin Approval'}
                      </span>
                      {row.rejection_reason && <p className="mt-1 max-w-[180px] text-[11px] text-red-600">{row.rejection_reason}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        {row.status === 'pending_admin_approval' ? (
                          <>
                            <button type="button" onClick={() => approveDemo(row)} disabled={processing} className="rounded-lg bg-care-green/10 p-2 text-[#2E7D32] hover:bg-care-green/20 disabled:opacity-50" title="Approve demo donation"><Check className="h-4 w-4" /></button>
                            <button type="button" onClick={() => { setDemoRejectTarget(row); setDemoRejectReason(''); }} disabled={processing} className="rounded-lg bg-care-red/10 p-2 text-[#C62828] hover:bg-care-red/20 disabled:opacity-50" title="Reject demo donation"><X className="h-4 w-4" /></button>
                          </>
                        ) : (
                          <span className="text-xs text-muted">{row.reviewed_at ? `Reviewed ${formatDateTime(row.reviewed_at)}` : '—'}</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-navy-100 bg-navy-50/50 px-4 py-3 text-xs text-muted">Demo donations are internal prototypes — no real payments, transfers or refunds are processed.</div>
        </div>
      )}

      <Modal open={!!rejectTarget} onClose={() => setRejectTarget(null)} title={`Reject donation ${rejectTarget?.reference || ''}`}>
        <div className="space-y-4">
          <p className="text-sm text-muted">Only proceed after verifying the donor’s bank beneficiary and initiating the actual refund transfer outside this application. The receipt will remain in “Refund processing” until separately confirmed.</p>
          <label className="block text-sm font-semibold text-ink">
            Rejection reason
            <textarea value={rejectReason} onChange={(event) => setRejectReason(event.target.value)} rows={3} maxLength={1000} className="mt-1 w-full rounded-xl border border-navy-100 px-4 py-3 text-sm" required />
          </label>
          <label className="block text-sm font-semibold text-ink">
            Outgoing bank transfer reference
            <input value={refundTransferReference} onChange={(event) => setRefundTransferReference(event.target.value)} maxLength={200} className="mt-1 w-full rounded-xl border border-navy-100 px-4 py-3 text-sm" required />
          </label>
          <label className="flex items-start gap-2 text-sm text-muted">
            <input type="checkbox" checked={beneficiaryVerified} onChange={(event) => setBeneficiaryVerified(event.target.checked)} className="mt-1" />
            I verified that the recipient bank account belongs to the original donor and initiated the refund.
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRejectTarget(null)}>Cancel</Button>
            <Button variant="danger" onClick={startRefund} disabled={processing || !rejectReason.trim() || !refundTransferReference.trim() || !beneficiaryVerified}>{processing ? 'Recording…' : 'Reject & record refund processing'}</Button>
          </div>
        </div>
      </Modal>

      <Modal open={!!confirmTarget} onClose={() => setConfirmTarget(null)} title={`Confirm refund ${confirmTarget?.reference || ''}`}>
        <div className="space-y-4">
          <p className="text-sm text-muted">Enter the completed refund transaction reference and confirm the outgoing transfer has cleared on the bank statement. Only then will the donation be marked refunded.</p>
          <label className="block text-sm font-semibold text-ink">
            Confirmed bank statement reference
            <input value={confirmationReference} onChange={(event) => setConfirmationReference(event.target.value)} maxLength={200} className="mt-1 w-full rounded-xl border border-navy-100 px-4 py-3 text-sm" required />
          </label>
          <label className="flex items-start gap-2 text-sm text-muted">
            <input type="checkbox" checked={refundStatementVerified} onChange={(event) => setRefundStatementVerified(event.target.checked)} className="mt-1" />
            I confirmed the outgoing refund is complete on the bank statement.
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirmTarget(null)}>Cancel</Button>
            <Button variant="primary" onClick={confirmRefund} disabled={processing || !confirmationReference.trim() || !refundStatementVerified}>{processing ? 'Confirming…' : 'Confirm bank refund'}</Button>
          </div>
        </div>
      </Modal>

      <Modal open={!!demoRejectTarget} onClose={() => setDemoRejectTarget(null)} title={`Reject demo donation ${demoRejectTarget?.demo_donation_id || ''}`}>
        <div className="space-y-4">
          <p className="text-sm text-muted">This marks the demo donation as rejected. No refund is processed — this is a demonstration only.</p>
          <label className="block text-sm font-semibold text-ink">
            Rejection reason (optional)
            <textarea value={demoRejectReason} onChange={(event) => setDemoRejectReason(event.target.value)} rows={3} maxLength={1000} className="mt-1 w-full rounded-xl border border-navy-100 px-4 py-3 text-sm" />
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDemoRejectTarget(null)}>Cancel</Button>
            <Button variant="danger" onClick={rejectDemo} disabled={processing}>{processing ? 'Rejecting…' : 'Reject donation'}</Button>
          </div>
        </div>
      </Modal>
    </Page>
  );
}
