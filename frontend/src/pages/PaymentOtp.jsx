import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, BadgeCheck, CalendarDays, Check, CreditCard, Download, Heart, Home, Loader2, Lock, ReceiptText, RefreshCw, ShieldCheck, User, Wallet } from 'lucide-react';
import { API_BASE_URL } from '../services/api';
import { formatMoney } from '../utils/format';

const post = (action, body) => fetch(`${API_BASE_URL}/demo-donations?action=${action}`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
}).then(async (r) => { const j = await r.json(); if (!r.ok || !j.success) throw new Error(j.message || 'Request failed.'); return j.data; });

const inputCls = (active) => `h-12 w-11 rounded-xl border bg-white text-center font-mono text-xl font-bold text-[#071629] outline-none transition-all duration-200 sm:h-14 sm:w-12 ${
  active ? 'border-[#1D4ED8] shadow-[0_0_0_4px_rgba(29,78,216,0.15)]' : 'border-[#DCE4EE] focus:border-[#1D4ED8]/60'
}`;

function OtpBoxes({ value, onChange, disabled }) {
  const refs = useRef([]);
  const digits = value.padEnd(6, ' ').slice(0, 6).split('');

  const setDigit = (i, d) => {
    const next = (value + '      ').slice(0, 6).split('');
    next[i] = d;
    onChange(next.join('').replace(/ /g, ''));
    if (d && i < 5) refs.current[i + 1]?.focus();
  };

  const onKey = (i, e) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (digits[i].trim()) setDigit(i, '');
      else if (i > 0) { setDigit(i - 1, ''); refs.current[i - 1]?.focus(); }
    } else if (e.key === 'ArrowLeft' && i > 0) refs.current[i - 1]?.focus();
    else if (e.key === 'ArrowRight' && i < 5) refs.current[i + 1]?.focus();
  };

  const onPaste = (e) => {
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (text) { e.preventDefault(); onChange(text); refs.current[Math.min(text.length, 5)]?.focus(); }
  };

  return (
    <div className="flex justify-center gap-2 sm:gap-2.5" onPaste={onPaste}>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          value={d.trim()}
          disabled={disabled}
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          onChange={(e) => setDigit(i, e.target.value.replace(/\D/g, '').slice(-1))}
          onKeyDown={(e) => onKey(i, e)}
          onFocus={(e) => e.target.select()}
          className={inputCls(false)}
          aria-label={`Digit ${i + 1}`}
        />
      ))}
    </div>
  );
}

export default function PaymentOtp() {
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const { state } = useLocation();
  const id = state?.id || '';
  const txn = state?.txn || '';
  const amount = state?.amount || '0.00';
  const currency = state?.currency || 'USD';
  const brand = state?.brand || '';
  const phone = (state?.phone || '').trim();
  const maskedPhone = (() => {
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 6) return phone || '+94 7X XXX XX89';
    const ccLen = phone.startsWith('+') ? Math.min(2, digits.length - 4) : 0;
    const cc = ccLen ? `+${digits.slice(0, ccLen)}` : '';
    const rest = digits.slice(ccLen);
    const masked = 'X'.repeat(Math.max(3, rest.length - 2)) + rest.slice(-2);
    return `${cc} ${masked.replace(/(.{3})(?=.)/g, '$1 ')}`.trim();
  })();

  const [otp, setOtp] = useState('');
  const [demoOtp, setDemoOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [shake, setShake] = useState(0);
  const [done, setDone] = useState(null);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => { sendOtp(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const t = setInterval(() => setResendIn((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [resendIn]);

  const sendingRef = useRef(false);
  const sendOtp = async () => {
    if (sendingRef.current) return; // prevent duplicate request-otp races (StrictMode double-mount, rapid resend)
    sendingRef.current = true;
    setBusy(true); setError('');
    try {
      const data = await post('request-otp', { id });
      setDemoOtp(data.demo_otp);
      setResendIn(60);
    } catch (e) { setError(e.message); }
    finally { sendingRef.current = false; setBusy(false); }
  };

  const verify = async (e) => {
    e.preventDefault();
    if (otp.length !== 6 || busy) return;
    setBusy(true); setError('');
    try {
      const data = await post('verify-otp', { id, otp });
      setDone(data);
    } catch (err) {
      setError(err.message);
      setShake((s) => s + 1);
      setOtp('');
    }
    finally { setBusy(false); }
  };

  const downloadReceipt = () => {
    navigate(`/receipt?id=${encodeURIComponent(id)}`);
  };

  if (done) {
    const verifiedAt = new Date().toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
    const rows = [
      { icon: ReceiptText, label: 'Donation ID', value: id, mono: true },
      { icon: ShieldCheck, label: 'Demo Transaction ID', value: done.demo_txn_id || txn, mono: true },
      { icon: Wallet, label: 'Donation Amount', value: formatMoney(amount, currency), bold: true },
      { icon: CreditCard, label: 'Payment Method', value: brand ? brand.charAt(0).toUpperCase() + brand.slice(1) : '—' },
      { icon: User, label: 'Donation Type', value: 'Individual Donation' },
      { icon: BadgeCheck, label: 'Verification Status', value: 'Successful (Demo)', green: true },
      { icon: CalendarDays, label: 'Verified On', value: verifiedAt },
    ];
    const particles = [0, 60, 120, 180, 240, 300].map((deg) => ({
      x: Math.cos((deg * Math.PI) / 180) * 74,
      y: Math.sin((deg * Math.PI) / 180) * 74,
      delay: 0.55 + Math.random() * 0.15,
    }));
    return (
      <div className="flex min-h-screen items-center justify-center bg-white px-4 py-10">
        <motion.div
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="relative w-full max-w-lg"
        >
          <div className="pointer-events-none absolute -inset-8 rounded-[36px] bg-gradient-to-b from-[#EFF6FF] via-transparent to-[#E2E8F0]/50 blur-2xl" aria-hidden="true" />
          <div className="relative rounded-3xl border border-[#E2E8F0] bg-white/85 p-7 text-center shadow-[0_30px_80px_-30px_rgba(7,22,41,0.3)] backdrop-blur-xl sm:p-9">
            {/* Animated success emblem */}
            <div className="relative mx-auto h-28 w-28">
              <motion.div
                initial={reduced ? false : { scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
                className="absolute inset-0 rounded-full border-2 border-dashed border-[#1D4ED8]/30"
              />
              <motion.div
                initial={reduced ? false : { scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 220, damping: 15, delay: 0.25 }}
                className="absolute inset-2 rounded-full bg-[#071629] shadow-[0_16px_40px_-12px_rgba(7,22,41,0.55)]"
              />
              <motion.svg viewBox="0 0 24 24" className="absolute inset-0 m-auto h-12 w-12 text-white" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
                <motion.path d="M4.5 12.5l5 5L19.5 7" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, delay: 0.55, ease: 'easeOut' }} />
              </motion.svg>
              {particles.map((p, i) => (
                <motion.span
                  key={i}
                  initial={{ opacity: 0, x: 0, y: 0, scale: 0.4 }}
                  animate={{ opacity: [0, 1, 0], x: p.x, y: p.y, scale: [0.4, 1, 0.6] }}
                  transition={{ duration: 0.9, delay: p.delay, ease: 'easeOut' }}
                  className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#1D4ED8]"
                />
              ))}
              <motion.span
                initial={{ scale: 0.6, opacity: 0.7 }}
                animate={{ scale: 1.9, opacity: 0 }}
                transition={{ duration: 1.1, delay: 0.5, ease: 'easeOut' }}
                className="absolute inset-2 rounded-full border-2 border-[#1D4ED8]/50"
              />
            </div>

            <motion.div initial={reduced ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.7 }}>
              <span className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1 text-[11px] font-semibold text-[#16A34A]"><span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" /> Payment Verified</span>
              <h1 className="mt-3 font-serif text-3xl font-bold text-[#071629]">Payment Verified Successfully!</h1>
              <p className="mt-2 text-sm leading-6 text-[#64748B]">Thank you for supporting our NGO. Your generosity makes a meaningful difference in people's lives.</p>
              <p className="mt-1 text-sm font-medium text-[#102A43]">Your donation has been successfully verified.</p>
            </motion.div>

            {/* Donation confirmation card */}
            <motion.div
              initial={reduced ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.85 }}
              className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-5 text-left shadow-[0_12px_30px_-18px_rgba(7,22,41,0.25)]"
            >
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#64748B]">Donation Confirmation</p>
              <div className="mt-3 divide-y divide-[#E2E8F0]">
                {rows.map(({ icon: Icon, label, value, mono, bold, green }) => (
                  <div key={label} className="flex items-center gap-3 py-2.5 text-sm">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1D4ED8]"><Icon className="h-4 w-4" /></span>
                    <span className="flex-1 text-[#64748B]">{label}</span>
                    <span className={`text-right ${mono ? 'font-mono text-xs' : ''} ${bold ? 'text-base font-bold' : 'font-semibold'} ${green ? 'text-[#16A34A]' : 'text-[#071629]'}`}>{value}</span>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Thank-you section */}
            <motion.div
              initial={reduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 1 }}
              className="mt-5 flex items-center gap-4 rounded-2xl border border-[#E2E8F0] bg-gradient-to-r from-[#EFF6FF] to-white p-4 text-left"
            >
              <motion.span animate={reduced ? {} : { y: [0, -4, 0] }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#071629] text-white">
                <Heart className="h-5 w-5 fill-current" />
              </motion.span>
              <div>
                <p className="text-sm font-bold text-[#071629]">Together, We Make a Difference</p>
                <p className="mt-0.5 text-xs leading-5 text-[#64748B]">Your support helps us continue our mission and create a better future for those in need.</p>
              </div>
            </motion.div>

            {done.sms && (
              <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-white p-3 text-left">
                <p className="rounded-lg bg-[#EFF6FF] px-3 py-2 text-sm text-[#071629]">{done.sms.message}</p>
                <p className="mt-1.5 text-[11px] text-[#64748B]">{done.sms.mobile || 'No mobile'} · <span className="font-semibold text-[#1D4ED8]">Demo SMS – Not Actually Sent</span></p>
              </div>
            )}
            <p className="mt-4 rounded-xl bg-[#EFF6FF] px-3 py-2 text-xs text-[#102A43]">Demo transaction only. No real payment was processed and no funds were transferred.</p>

            <motion.div
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 1.15 }}
              className="mt-6 flex flex-col gap-2.5 sm:flex-row"
            >
              <button type="button" onClick={downloadReceipt} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#071629] px-4 py-3.5 text-sm font-semibold text-white shadow-[0_12px_26px_-12px_rgba(7,22,41,0.7)] transition hover:bg-[#102A43] active:scale-[0.99]"><Download className="h-4 w-4" /> Download Donation Receipt</button>
              <button type="button" onClick={() => navigate('/')} className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#071629] bg-white px-4 py-3.5 text-sm font-semibold text-[#071629] transition hover:bg-[#EFF6FF] active:scale-[0.99]"><Home className="h-4 w-4" /> Return to Home</button>
            </motion.div>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-white px-4 py-10">
      <motion.div
        initial={reduced ? false : { opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-md"
      >
        <div className="pointer-events-none absolute -inset-6 rounded-[32px] bg-gradient-to-br from-[#EAF2FF] via-transparent to-[#DCE4EE]/60 blur-2xl" aria-hidden="true" />
        <div className="relative overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white/85 p-7 shadow-[0_30px_80px_-30px_rgba(7,22,41,0.3)] backdrop-blur-xl sm:p-9">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#071629] via-[#1D4ED8] to-[#071629]" aria-hidden="true" />
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#1D4ED8]">Secure Checkout</p>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#1D4ED8]"><ShieldCheck className="h-3 w-3" /> Secure</span>
          </div>
          <button type="button" onClick={() => navigate(-1)} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] transition hover:text-[#071629]"><ArrowLeft className="h-4 w-4" /> Back to Checkout</button>
          <h1 className="mt-3 font-serif text-2xl font-bold text-[#071629]">Verify Your Payment</h1>
          <p className="mt-1.5 text-sm text-[#64748B]">Enter the 6-digit verification code sent to your registered mobile number.</p>
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#EFF6FF] px-2.5 py-1 font-mono text-sm font-semibold text-[#071629]"><Lock className="h-3.5 w-3.5 text-[#1D4ED8]" />{maskedPhone}</p>

          {!demoOtp ? (
            <button type="button" onClick={sendOtp} disabled={busy} className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-[#071629] py-3.5 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(7,22,41,0.7)] transition hover:bg-[#102A43] active:scale-[0.99] disabled:opacity-60">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />} Send Demo OTP
            </button>
          ) : (
            <form onSubmit={verify} className="mt-6">
              <p className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-[#64748B]">Enter verification code</p>
              <p className="mb-3 text-[11px] text-[#94A3B8]">6-digit demo OTP input • Paste supported</p>
              <p className="mb-4 rounded-xl border border-dashed border-[#1D4ED8]/40 bg-[#EFF6FF] px-3 py-2 text-center text-xs text-[#102A43]">Demo code: <span className="font-mono font-bold tracking-widest text-[#071629]">{demoOtp}</span></p>
              <motion.div key={shake} animate={shake ? { x: [0, -8, 8, -5, 5, 0] } : {}} transition={{ duration: 0.4 }}>
                <OtpBoxes value={otp} onChange={setOtp} disabled={busy} />
              </motion.div>
              {error && <p className="mt-3 text-center text-sm font-medium text-[#B02A2A]">{error}</p>}
              <p className="mt-4 text-center text-xs text-[#64748B]">Didn't receive the code?</p>
              <button type="button" onClick={sendOtp} disabled={busy || resendIn > 0} className="mt-1 text-sm font-semibold text-[#1D4ED8] transition hover:text-[#071629] disabled:text-[#94A3B8]">
                {resendIn > 0 ? `Resend OTP in ${String(Math.floor(resendIn / 60)).padStart(2, '0')}:${String(resendIn % 60).padStart(2, '0')}` : 'Resend OTP'}
              </button>
              <button type="submit" disabled={busy || otp.length !== 6} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#071629] py-3.5 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(7,22,41,0.7)] transition hover:bg-[#102A43] active:scale-[0.99] disabled:opacity-50">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Verify &amp; Complete Donation
              </button>
            </form>
          )}
          {error && !demoOtp && <p className="mt-3 text-center text-sm font-medium text-[#B02A2A]">{error}</p>}
          <p className="mt-6 border-t border-[#E2E8F0] pt-4 text-center text-[11px] text-[#64748B]">Secure Demo Verification<br />Your donation journey makes a difference.</p>
        </div>
      </motion.div>
    </div>
  );
}
