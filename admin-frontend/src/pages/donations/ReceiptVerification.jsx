import { useState, useEffect } from 'react';
import { Check, X } from 'lucide-react';
import api from '../../services/api';
import { formatMoney } from '../../utils/format';

const dateTime = (value) => value ? new Date(value).toLocaleString() : '—';

export default function ReceiptVerification() {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [receiptUrl, setReceiptUrl] = useState('');
  const [receiptLoading, setReceiptLoading] = useState(false);
  const [bankReference, setBankReference] = useState('');
  const [bankAmount, setBankAmount] = useState('');
  const [bankStatementVerified, setBankStatementVerified] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  const fetchSubmissions = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await api.get('/admin/receipt-submissions');
      setSubmissions(response.data.data || []);
    } catch (requestError) {
      setError(requestError.message || 'Failed to load receipt submissions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubmissions();
  }, []);

  useEffect(() => {
    let cancelled = false;
    let objectUrl = '';
    setReceiptUrl('');
    if (!selectedSubmission?.id) return undefined;
    setReceiptLoading(true);
    api.get('/admin/receipt-submission-file', {
      params: { id: selectedSubmission.id },
      responseType: 'blob',
    }).then((response) => {
      if (!cancelled) {
        objectUrl = URL.createObjectURL(response.data);
        setReceiptUrl(objectUrl);
      }
    }).catch((requestError) => {
      if (!cancelled) setError(requestError.message || 'Failed to load receipt file.');
    }).finally(() => {
      if (!cancelled) setReceiptLoading(false);
    });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [selectedSubmission?.id]);

  const handleApprove = async () => {
    if (!selectedSubmission || !bankReference.trim() || !bankAmount.trim() || !bankStatementVerified) {
      setError('Confirm the bank statement review and enter the actual credited reference and amount.');
      return;
    }
    try {
      setProcessing(true);
      setError('');
      await api.post(`/admin/receipt-submissions-approve?id=${selectedSubmission.id}`, {
        bank_transaction_reference: bankReference.trim(),
        bank_transaction_amount: bankAmount.trim(),
        bank_statement_verified: bankStatementVerified,
      });
      setSelectedSubmission(null);
      setBankReference('');
      setBankAmount('');
      setBankStatementVerified(false);
      await fetchSubmissions();
    } catch (requestError) {
      setError(requestError.message || 'Failed to verify bank credit.');
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!selectedSubmission || !rejectionReason.trim()) {
      setError('A reason is required to reject the receipt.');
      return;
    }
    try {
      setProcessing(true);
      setError('');
      await api.post(`/admin/receipt-submissions-reject?id=${selectedSubmission.id}`, {
        reason: rejectionReason.trim(),
      });
      setSelectedSubmission(null);
      setRejectionReason('');
      await fetchSubmissions();
    } catch (requestError) {
      setError(requestError.message || 'Failed to reject receipt.');
    } finally {
      setProcessing(false);
    }
  };

  const statusBadge = (status) => {
    const styles = {
      pending_verification: 'bg-yellow-100 text-yellow-800',
      verified: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800',
      refund_processing: 'bg-orange-100 text-orange-800',
      refunded: 'bg-gray-100 text-gray-800',
    };
    const labels = {
      pending_verification: 'Pending verification',
      verified: 'Payment verified',
      rejected: 'Rejected',
      refund_processing: 'Refund processing',
      refunded: 'Refunded',
    };
    return <span className={`rounded-full px-2 py-1 text-xs font-medium ${styles[status] || 'bg-gray-100 text-gray-800'}`}>{labels[status] || status}</span>;
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Bank Transfer Verification</h1>
        <p className="mt-1 text-gray-600">Confirm the actual credit against bank records. An uploaded receipt alone is not proof of payment.</p>
      </div>

      {error && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <div className="rounded-lg bg-white shadow">
            <div className="border-b p-4"><h2 className="font-semibold text-gray-900">Pending receipts</h2></div>
            <div className="max-h-[650px] divide-y overflow-y-auto">
              {loading ? <div className="p-6 text-center text-gray-500">Loading…</div> : submissions.length === 0 ? (
                <div className="p-6 text-center text-gray-500">No receipts are pending verification.</div>
              ) : submissions.map((submission) => (
                <button
                  type="button"
                  key={submission.id}
                  className={`block w-full p-4 text-left hover:bg-gray-50 ${selectedSubmission?.id === submission.id ? 'bg-blue-50' : ''}`}
                  onClick={() => {
                    setSelectedSubmission(submission);
                    setBankReference('');
                    setBankAmount('');
                    setBankStatementVerified(false);
                    setRejectionReason('');
                    setError('');
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-gray-900">{submission.organization_name || submission.donor_name}</p>
                      <p className="text-sm text-gray-600">{formatMoney(submission.donation_amount, submission.donation_currency)}</p>
                    </div>
                    {statusBadge(submission.payment_status)}
                  </div>
                  <p className="mt-1 text-xs text-gray-500">{submission.donation_reference} · {dateTime(submission.created_at)}</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-2">
          {selectedSubmission ? (
            <div className="rounded-lg bg-white p-6 shadow">
              <div className="mb-6 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">Receipt and donation details</h2>
                  <p className="mt-1 font-mono text-sm text-gray-600">{selectedSubmission.donation_reference}</p>
                </div>
                {statusBadge(selectedSubmission.payment_status)}
              </div>

              <dl className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div><dt className="text-sm font-medium text-gray-500">Donor / organization</dt><dd className="text-gray-900">{selectedSubmission.organization_name || selectedSubmission.donor_name}</dd></div>
                {selectedSubmission.organization_registration_number && <div><dt className="text-sm font-medium text-gray-500">Organization registration</dt><dd className="text-gray-900">{selectedSubmission.organization_registration_number}</dd></div>}
                <div><dt className="text-sm font-medium text-gray-500">Contact</dt><dd className="text-gray-900">{selectedSubmission.donor_name} · {selectedSubmission.donor_email} · {selectedSubmission.donor_phone}</dd></div>
                <div><dt className="text-sm font-medium text-gray-500">Address</dt><dd className="text-gray-900">{[selectedSubmission.donor_address_line1, selectedSubmission.donor_address_line2, selectedSubmission.donor_city, selectedSubmission.donor_state_province, selectedSubmission.donor_country, selectedSubmission.donor_postal_code].filter(Boolean).join(', ') || '—'}</dd></div>
                <div><dt className="text-sm font-medium text-gray-500">Campaign / cause</dt><dd className="text-gray-900">{selectedSubmission.campaign_name || selectedSubmission.cause_name || 'General Fund'}</dd></div>
                <div><dt className="text-sm font-medium text-gray-500">Donation amount</dt><dd className="font-semibold text-gray-900">{formatMoney(selectedSubmission.donation_amount, selectedSubmission.donation_currency)}</dd></div>
                <div><dt className="text-sm font-medium text-gray-500">Donor-reported transfer amount</dt><dd className="text-gray-900">{formatMoney(selectedSubmission.transfer_amount, selectedSubmission.donation_currency)}</dd></div>
                <div><dt className="text-sm font-medium text-gray-500">Selected receiving bank</dt><dd className="text-gray-900">{selectedSubmission.bank_name} · {selectedSubmission.account_number}</dd></div>
                <div><dt className="text-sm font-medium text-gray-500">Donor-reported transfer</dt><dd className="text-gray-900">{selectedSubmission.transaction_reference || 'No reference provided'} · {selectedSubmission.transfer_date || 'Date not provided'}</dd></div>
                <div><dt className="text-sm font-medium text-gray-500">Receipt submitted</dt><dd className="text-gray-900">{dateTime(selectedSubmission.created_at)}</dd></div>
              </dl>

              <div className="mb-6 rounded-lg border bg-gray-50 p-4">
                <p className="mb-2 text-sm font-medium text-gray-700">Uploaded receipt</p>
                {receiptLoading ? (
                  <p className="text-sm text-gray-500">Loading receipt…</p>
                ) : !receiptUrl ? (
                  <p className="text-sm text-gray-500">Receipt preview is unavailable.</p>
                ) : selectedSubmission.receipt_mime_type?.startsWith('image/') ? (
                  <img src={receiptUrl} alt="Uploaded transfer receipt" className="max-h-96 max-w-full rounded object-contain" />
                ) : (
                  <iframe src={receiptUrl} title="Uploaded bank transfer receipt" className="h-[600px] w-full rounded border bg-white" />
                )}
              </div>

              {selectedSubmission.payment_status === 'pending_verification' && (
                <div className="space-y-4 border-t pt-5">
                  <label className="block text-sm font-medium text-gray-700">
                    Actual bank transaction reference
                    <input
                      value={bankReference}
                      onChange={(event) => setBankReference(event.target.value)}
                      maxLength={190}
                      className="mt-1 block w-full rounded-lg border px-3 py-2"
                      placeholder="Enter the reference from the bank statement"
                      required
                    />
                  </label>
                  <label className="block text-sm font-medium text-gray-700">
                    Actual credited amount ({selectedSubmission.donation_currency})
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={bankAmount}
                      onChange={(event) => setBankAmount(event.target.value)}
                      className="mt-1 block w-full rounded-lg border px-3 py-2"
                      placeholder="Enter the amount shown in the bank statement"
                      required
                    />
                  </label>
                  <label className="flex items-start gap-2 text-sm text-gray-700">
                    <input type="checkbox" checked={bankStatementVerified} onChange={(event) => setBankStatementVerified(event.target.checked)} className="mt-1" />
                    I confirmed this transaction reference and credited amount against the organization’s bank records.
                  </label>
                  <label className="block text-sm font-medium text-gray-700">
                    Rejection reason (required only when rejecting)
                    <textarea
                      value={rejectionReason}
                      onChange={(event) => setRejectionReason(event.target.value)}
                      maxLength={1000}
                      rows={3}
                      className="mt-1 block w-full rounded-lg border px-3 py-2"
                      placeholder="Explain what could not be verified"
                    />
                  </label>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <button type="button" onClick={handleApprove} disabled={processing || !bankReference.trim() || !bankAmount.trim() || !bankStatementVerified} className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-green-700 px-4 py-2 text-white hover:bg-green-800 disabled:opacity-50">
                      <Check className="h-4 w-4" />Verify actual bank credit
                    </button>
                    <button type="button" onClick={handleReject} disabled={processing || !rejectionReason.trim()} className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-white hover:bg-red-800 disabled:opacity-50">
                      <X className="h-4 w-4" />Reject receipt
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-lg bg-white p-12 text-center text-gray-500 shadow">Select a receipt to review.</div>
          )}
        </div>
      </div>
    </div>
  );
}
