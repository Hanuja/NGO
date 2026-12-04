import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Search, ShieldCheck } from 'lucide-react';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { formatMoney } from '../utils/format';
import { API_BASE_URL } from '../services/api';

const STATUS_STYLES = {
  pending_admin_approval: 'bg-amber-100 text-amber-800',
  approved_demo: 'bg-emerald-100 text-emerald-800',
  rejected_demo: 'bg-red-100 text-red-700',
  completed_demo: 'bg-emerald-100 text-emerald-800',
};
const STATUS_LABELS = {
  pending_admin_approval: 'Pending Admin Approval',
  approved_demo: 'Approved – Demo',
  rejected_demo: 'Rejected – Demo',
  completed_demo: 'Completed – Demo',
};

export default function DemoStatus() {
  useDocumentTitle('Demo Donation Status');
  const navigate = useNavigate();
  const [id, setId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [row, setRow] = useState(null);
  const [otpStep, setOtpStep] = useState(false);
  const [demoOtp, setDemoOtp] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpError, setOtpError] = useState('');
  const [bankSms, setBankSms] = useState(null);

  const post = (action, body) => fetch(`${API_BASE_URL}/demo-donations?action=${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).then(async (r) => { const j = await r.json(); if (!r.ok || !j.success) throw new Error(j.message || 'Request failed.'); return j.data; });

  const requestOtp = async () => {
    setOtpBusy(true); setOtpError('');
    try {
      const data = await post('request-otp', { id: row.demo_donation_id });
      setDemoOtp(data.demo_otp);
      setOtpStep(true);
    } catch (e) { setOtpError(e.message); }
    finally { setOtpBusy(false); }
  };

  const verifyOtp = async (e) => {
    e.preventDefault();
    setOtpBusy(true); setOtpError('');
    try {
      const data = await post('verify-otp', { id: row.demo_donation_id, otp: otpInput });
      setBankSms(data.sms || null);
      setRow((r) => ({ ...r, status: 'completed_demo' }));
      setOtpStep(false);
    } catch (err) { setOtpError(err.message); }
    finally { setOtpBusy(false); }
  };

  const lookup = async (e) => {
    e?.preventDefault();
    const ref = id.trim().toUpperCase();
    if (!ref) return;
    setLoading(true);
    setError('');
    setRow(null);
    try {
      const res = await fetch(`${API_BASE_URL}/demo-donations?action=status&id=${encodeURIComponent(ref)}`);
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Not found.');
      setRow(json.data);
    } catch (err) {
      setError(err.message || 'Donation not found.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] py-8 sm:py-12">
      <div className="mx-auto max-w-2xl px-4">
        <button type="button" onClick={() => navigate(-1)} className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[#0B1F3A] hover:text-[#315F91]">
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-[#142F50]/15 bg-white p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#315F91]">DEMO</p>
          <h1 className="mt-1 text-xl font-bold text-[#0B1F3A]">Donation status</h1>
          <p className="mt-1 text-sm text-[#315F91]">Enter your Demo Donation ID (e.g. DM-20261204-000001) to check approval status.</p>

          <form onSubmit={lookup} className="mt-5 flex gap-2">
            <input value={id} onChange={(e) => setId(e.target.value)} placeholder="DM-20261204-000001" className="flex-1 rounded-xl border border-[#142F50]/20 px-4 py-3 font-mono text-sm outline-none focus:border-[#315F91] focus:ring-4 focus:ring-[#315F91]/10" />
            <button type="submit" disabled={loading} className="inline-flex items-center gap-2 rounded-xl bg-[#0B1F3A] px-5 py-3 text-sm font-semibold text-white hover:bg-[#142F50] disabled:opacity-60">
              <Search className="h-4 w-4" /> {loading ? 'Checking…' : 'Check'}
            </button>
          </form>
          {error && <p className="mt-3 text-sm text-[#B02A2A]">{error}</p>}

          {row && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-6 rounded-xl border border-[#142F50]/10 bg-[#F8FAFC] p-5">
              <div className="flex items-center justify-between">
                <p className="font-mono text-sm font-bold text-[#0B1F3A]">{row.demo_donation_id}</p>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLES[row.status] || 'bg-navy-100 text-navy-700'}`}>{STATUS_LABELS[row.status] || row.status}</span>
              </div>
              <dl className="mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between"><dt className="text-[#315F91]">Organization</dt><dd className="font-semibold text-[#0B1F3A]">{row.org_name}</dd></div>
                <div className="flex justify-between"><dt className="text-[#315F91]">Campaign</dt><dd className="font-semibold text-[#0B1F3A]">{row.campaign_title || '—'}</dd></div>
                <div className="flex justify-between"><dt className="text-[#315F91]">Amount</dt><dd className="font-bold text-[#0B1F3A]">{formatMoney(row.amount, row.currency)}</dd></div>
                <div className="flex justify-between"><dt className="text-[#315F91]">Card brand</dt><dd className="font-semibold capitalize text-[#0B1F3A]">{row.card_brand || '—'}</dd></div>
                <div className="flex justify-between"><dt className="text-[#315F91]">Submitted</dt><dd className="font-semibold text-[#0B1F3A]">{new Date(row.created_at).toLocaleString()}</dd></div>
              </dl>
              {row.status === 'approved_demo' && !otpStep && (
                <div className="mt-4 rounded-xl bg-emerald-50 px-4 py-3">
                  <p className="flex items-center gap-2 text-sm font-semibold text-emerald-800"><ShieldCheck className="h-4 w-4" /> Admin Approval Successful</p>
                  <p className="mt-1 text-sm text-emerald-700">Your donation request has been approved by our administration. Please complete the final demo verification.</p>
                  <button type="button" onClick={requestOtp} disabled={otpBusy} className="mt-3 rounded-xl bg-[#0B1F3A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#142F50] disabled:opacity-60">
                    {otpBusy ? 'Sending…' : 'Send Demo OTP'}
                  </button>
                </div>
              )}
              {otpStep && (
                <form onSubmit={verifyOtp} className="mt-4 rounded-xl border border-[#142F50]/10 bg-white p-4">
                  <p className="text-sm font-semibold text-[#0B1F3A]">Enter Demo OTP</p>
                  <p className="mt-1 text-xs text-[#315F91]">Demo OTP (not actually sent): <span className="font-mono font-bold">{demoOtp}</span></p>
                  <div className="mt-3 flex gap-2">
                    <input value={otpInput} onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" placeholder="6-digit OTP" className="flex-1 rounded-xl border border-[#142F50]/20 px-4 py-2.5 text-center font-mono text-lg tracking-[0.4em] outline-none focus:border-[#315F91]" />
                    <button type="submit" disabled={otpBusy || otpInput.length !== 6} className="rounded-xl bg-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#142F50] disabled:opacity-60">{otpBusy ? 'Verifying…' : 'Verify OTP'}</button>
                  </div>
                  <button type="button" onClick={requestOtp} disabled={otpBusy} className="mt-2 text-xs font-semibold text-[#315F91] hover:underline">Resend OTP</button>
                </form>
              )}
              {otpError && <p className="mt-3 text-sm text-[#B02A2A]">{otpError}</p>}
              {row.status === 'completed_demo' && (
                <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-white"><ShieldCheck className="h-8 w-8" /></div>
                  <h3 className="mt-3 text-lg font-bold text-emerald-900">Donation Successful!</h3>
                  <p className="mt-1 text-sm text-emerald-700">Thank you for supporting our NGO. Your donation verification has been completed successfully.</p>
                  <p className="mt-3 rounded-lg bg-white/70 px-3 py-2 text-xs text-emerald-800">Demo transaction only. No real payment was processed and no funds were transferred.</p>
                  {bankSms && (
                    <div className="mt-3 rounded-xl bg-white p-3 text-left">
                      <p className="rounded-lg bg-navy-50 px-3 py-2 text-sm text-ink">{bankSms.message}</p>
                      <p className="mt-1.5 text-[11px] text-muted">{bankSms.mobile || 'No mobile'} · <span className="font-semibold text-sky-700">Demo SMS – Not Actually Sent</span></p>
                    </div>
                  )}
                </div>
              )}
              {row.status === 'rejected_demo' && (
                <div className="mt-4 rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-700">
                  <p className="font-semibold">Your donation request was rejected.</p>
                  {row.rejection_reason && <p className="mt-1">Reason: {row.rejection_reason}</p>}
                  <p className="mt-1 text-xs">A refund would be initiated in a real payment integration. (Demo — no refund was processed.)</p>
                </div>
              )}
              {row.status === 'pending_admin_approval' && (
                <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2.5 text-sm text-amber-800">Pending admin approval. This page updates when the admin reviews your submission.</p>
              )}
            </motion.div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
