import { useState, useEffect } from 'react';
import { Copy, Check, Building2, Calendar, DollarSign, Hash } from 'lucide-react';
import ReceiptUpload from './ReceiptUpload';
import { formatMoney } from '../../utils/format';
import { API_BASE_URL } from '../../services/api';

export default function BankTransferForm({ donationId, amount, currency, onSuccess, onError }) {
  const [bankAccounts, setBankAccounts] = useState([]);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [form, setForm] = useState({
    transaction_reference: '',
    transfer_date: new Date().toISOString().split('T')[0],
    transfer_amount: amount,
  });
  const [receiptFile, setReceiptFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(null);

  useEffect(() => {
    loadBankAccounts();
  }, [currency]);

  const loadBankAccounts = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/bank-accounts?currency=${currency}`);
      const data = await res.json();
      if (data.success) {
        setBankAccounts(data.data);
        if (data.data.length > 0) {
          setSelectedAccount(data.data[0]);
        }
      }
    } catch (err) {
      setError('Failed to load bank accounts');
    }
  };

  const copyToClipboard = (text, field) => {
    navigator.clipboard.writeText(text);
    setCopied(field);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedAccount) {
      setError('Please select a bank account');
      return;
    }
    if (!receiptFile) {
      setError('Please upload your bank receipt');
      return;
    }
    if (!form.transaction_reference) {
      setError('Transaction reference is required');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('donation_id', donationId);
      formData.append('bank_account_id', selectedAccount.id);
      formData.append('transaction_reference', form.transaction_reference);
      formData.append('transfer_date', form.transfer_date);
      formData.append('transfer_amount', form.transfer_amount);
      formData.append('receipt_file', receiptFile);

      const res = await fetch(`${API_BASE_URL}/receipt-submissions`, {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Submission failed');

      onSuccess(data.data);
    } catch (err) {
      setError(err.message);
      onError?.(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (bankAccounts.length === 0) {
    return (
      <div className="rounded-xl bg-care-red/10 px-4 py-3 text-sm text-care-red">
        No bank accounts available for {currency}. Please contact support.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="rounded-xl bg-care-red/10 px-4 py-3 text-sm text-care-red" role="alert">
          {error}
        </div>
      )}

      {/* Bank Account Selection */}
      <div>
        <label className="label">Select Bank Account *</label>
        <div className="grid gap-3 sm:grid-cols-2">
          {bankAccounts.map((account) => (
            <button
              key={account.id}
              type="button"
              onClick={() => setSelectedAccount(account)}
              className={`rounded-xl border-2 p-4 text-left transition ${
                selectedAccount?.id === account.id
                  ? 'border-navy bg-sky/60'
                  : 'border-navy-200 bg-white hover:border-navy/50'
              }`}
            >
              <div className="flex items-start gap-3">
                <Building2 className="h-5 w-5 text-navy mt-1" />
                <div>
                  <p className="font-semibold text-ink">{account.bank_name}</p>
                  <p className="text-sm text-muted">{account.account_holder_name}</p>
                  <p className="text-sm text-muted">{account.branch_name}</p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Bank Account Details */}
      {selectedAccount && (
        <div className="rounded-xl border border-navy-100 bg-sky/60 p-4 space-y-3">
          <h3 className="font-semibold text-ink">Bank Account Details</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted">Account Number</span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-semibold">{selectedAccount.account_number}</span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(selectedAccount.account_number, 'account')}
                  className="rounded p-1 text-muted hover:text-ink transition"
                >
                  {copied === 'account' ? <Check className="h-4 w-4 text-care-green" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted">Account Type</span>
              <span className="text-sm font-semibold">{selectedAccount.account_type}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted">Currency</span>
              <span className="text-sm font-semibold">{selectedAccount.currency}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted">Branch</span>
              <span className="text-sm font-semibold">{selectedAccount.branch_name}</span>
            </div>
          </div>
          {selectedAccount.transfer_instructions && (
            <div className="mt-3 rounded-lg bg-white p-3 text-sm text-muted">
              <p className="font-semibold text-ink mb-1">Transfer Instructions:</p>
              {selectedAccount.transfer_instructions}
            </div>
          )}
        </div>
      )}

      {/* Transfer Details */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Transaction Reference *</label>
          <div className="relative">
            <Hash className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={form.transaction_reference}
              onChange={(e) => setForm({ ...form, transaction_reference: e.target.value })}
              className="input pl-10"
              placeholder="Enter transaction reference"
              required
            />
          </div>
        </div>
        <div>
          <label className="label">Transfer Date *</label>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="date"
              value={form.transfer_date}
              onChange={(e) => setForm({ ...form, transfer_date: e.target.value })}
              className="input pl-10"
              required
            />
          </div>
        </div>
        <div className="sm:col-span-2">
          <label className="label">Transfer Amount *</label>
          <div className="relative">
            <DollarSign className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="number"
              value={form.transfer_amount}
              onChange={(e) => setForm({ ...form, transfer_amount: e.target.value })}
              className="input pl-10"
              min="0.01"
              step="0.01"
              required
            />
          </div>
        </div>
      </div>

      {/* Receipt Upload */}
      <div>
        <label className="label">Upload Bank Receipt *</label>
        <ReceiptUpload
          onUpload={(file) => setReceiptFile(file)}
          bankAccount={selectedAccount}
          disabled={loading}
        />
      </div>

      <button
        type="submit"
        disabled={loading || !selectedAccount || !receiptFile}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy py-4 font-semibold text-white transition hover:bg-royal disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? 'Submitting...' : 'Submit Receipt for Verification'}
      </button>

      <p className="text-center text-xs text-muted">
        Your receipt will be verified by our team. Payment will be marked as paid after approval.
      </p>
    </form>
  );
}
