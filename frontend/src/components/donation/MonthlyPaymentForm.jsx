import { useState } from 'react';
import { Calendar, CreditCard, ShieldCheck, Check } from 'lucide-react';
import { donationService } from '../../services/donationService';
import { API_BASE_URL } from '../../services/api';

export default function MonthlyPaymentForm({ config, onBack }) {
  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    country: 'LK',
    currency: 'LKR',
    monthly_amount: '1000',
    start_date: new Date().toISOString().split('T')[0],
    payment_method: 'card',
    accept_terms: false,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [subscriptionId, setSubscriptionId] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.accept_terms) {
      setError('You must accept the terms and conditions');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE_URL}/monthly-subscriptions/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to create subscription');
      setSubscriptionId(data.data.id);
      setSuccess(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const calculateAnnualTotal = () => {
    return (parseFloat(form.monthly_amount) * 12).toFixed(2);
  };

  if (success) {
    return (
      <div className="card p-8 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-care-green/20">
          <Check className="h-8 w-8 text-care-green" />
        </div>
        <h2 className="mt-6 text-2xl font-bold text-ink">Monthly Subscription Created!</h2>
        <p className="mt-3 text-muted">
          Thank you for your commitment. Your monthly payments will begin on {form.start_date}.
        </p>
        <div className="mt-6 rounded-xl bg-sky/60 p-4">
          <p className="text-sm text-muted">Monthly Amount</p>
          <p className="text-2xl font-bold text-ink">{form.currency} {form.monthly_amount}</p>
          <p className="mt-2 text-sm text-muted">Annual Total</p>
          <p className="text-xl font-bold text-ink">{form.currency} {calculateAnnualTotal()}</p>
        </div>
        <button onClick={onBack} className="mt-6 rounded-xl bg-navy px-6 py-3 font-semibold text-white hover:bg-royal transition">
          Back to Donation
        </button>
      </div>
    );
  }

  return (
    <div className="card p-6 sm:p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-ink">Monthly Payment</h2>
          <p className="mt-1 text-sm text-muted">Set up your recurring monthly donation</p>
        </div>
        <button onClick={onBack} className="text-sm font-semibold text-royal hover:underline">
          Back to One-time
        </button>
      </div>

      {error && (
        <div className="mb-6 rounded-xl bg-care-red/10 px-4 py-3 text-sm text-care-red" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">First Name *</label>
            <input
              type="text"
              value={form.first_name}
              onChange={(e) => setForm({ ...form, first_name: e.target.value })}
              className="input"
              required
            />
          </div>
          <div>
            <label className="label">Last Name *</label>
            <input
              type="text"
              value={form.last_name}
              onChange={(e) => setForm({ ...form, last_name: e.target.value })}
              className="input"
              required
            />
          </div>
          <div>
            <label className="label">Email Address *</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="input"
              required
            />
          </div>
          <div>
            <label className="label">Mobile Number</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="input"
            />
          </div>
          <div>
            <label className="label">Country *</label>
            <select
              value={form.country}
              onChange={(e) => setForm({ ...form, country: e.target.value })}
              className="input"
              required
            >
              <option value="LK">Sri Lanka</option>
              <option value="US">United States</option>
              <option value="GB">United Kingdom</option>
              <option value="IN">India</option>
              <option value="AU">Australia</option>
              <option value="CA">Canada</option>
            </select>
          </div>
          <div>
            <label className="label">Currency *</label>
            <select
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              className="input"
              required
            >
              <option value="LKR">LKR - Sri Lankan Rupee</option>
              <option value="USD">USD - US Dollar</option>
              <option value="EUR">EUR - Euro</option>
              <option value="GBP">GBP - British Pound</option>
            </select>
          </div>
          <div>
            <label className="label">Monthly Amount *</label>
            <input
              type="number"
              value={form.monthly_amount}
              onChange={(e) => setForm({ ...form, monthly_amount: e.target.value })}
              className="input"
              min="1"
              step="0.01"
              required
            />
          </div>
          <div>
            <label className="label">Payment Start Date *</label>
            <input
              type="date"
              value={form.start_date}
              onChange={(e) => setForm({ ...form, start_date: e.target.value })}
              className="input"
              required
            />
          </div>
        </div>

        <div className="rounded-xl border border-navy-100 bg-sky/60 p-4">
          <div className="flex items-center gap-2 mb-3">
            <Calendar className="h-5 w-5 text-navy" />
            <span className="font-semibold text-ink">Payment Summary</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <p className="text-xs text-muted">Monthly Amount</p>
              <p className="text-lg font-bold text-ink">{form.currency} {form.monthly_amount}</p>
            </div>
            <div>
              <p className="text-xs text-muted">Annual Total</p>
              <p className="text-lg font-bold text-ink">{form.currency} {calculateAnnualTotal()}</p>
            </div>
            <div>
              <p className="text-xs text-muted">Next Payment Date</p>
              <p className="text-lg font-bold text-ink">{form.start_date}</p>
            </div>
            <div>
              <p className="text-xs text-muted">Frequency</p>
              <p className="text-lg font-bold text-ink">Monthly</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-navy-100 bg-sky/60 p-4">
          <div className="flex items-center gap-2 mb-3">
            <CreditCard className="h-5 w-5 text-navy" />
            <span className="font-semibold text-ink">Payment Method</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setForm({ ...form, payment_method: 'card' })}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                form.payment_method === 'card' ? 'bg-navy text-white' : 'bg-white text-ink hover:bg-sky/60'
              }`}
            >
              Card
            </button>
            <button
              type="button"
              onClick={() => setForm({ ...form, payment_method: 'bank' })}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                form.payment_method === 'bank' ? 'bg-navy text-white' : 'bg-white text-ink hover:bg-sky/60'
              }`}
            >
              Bank Transfer
            </button>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <input
            type="checkbox"
            id="accept_terms"
            checked={form.accept_terms}
            onChange={(e) => setForm({ ...form, accept_terms: e.target.checked })}
            className="mt-1 h-5 w-5 rounded border-navy-200 accent-navy"
            required
          />
          <label htmlFor="accept_terms" className="text-sm text-muted">
            I agree to the <a href="/terms" target="_blank" rel="noreferrer" className="font-semibold text-royal underline">terms</a> and{' '}
            <a href="/privacy-policy" target="_blank" rel="noreferrer" className="font-semibold text-royal underline">privacy policy</a>. I understand this is a manual monthly payment and I will make payments each month.
          </label>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy py-4 font-semibold text-white transition hover:bg-royal disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ShieldCheck className="h-5 w-5" />
          {loading ? 'Creating Subscription...' : 'Create Monthly Subscription'}
        </button>

        <p className="text-center text-xs text-muted">
          This is a manual monthly payment. You will receive reminders to make your payment each month.
        </p>
      </form>
    </div>
  );
}
