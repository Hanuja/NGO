import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, CreditCard, Eye, EyeOff, Loader2, Lock, ShieldCheck } from 'lucide-react';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { formatMoney } from '../utils/format';
import { API_BASE_URL } from '../services/api';

/* ------------------------------------------------------------------ */
/* Demo-only helpers — values never leave the browser                  */
/* ------------------------------------------------------------------ */
const detectBrand = (digits) => {
  if (/^4/.test(digits)) return 'visa';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'mastercard';
  if (/^3[47]/.test(digits)) return 'amex';
  return 'unknown';
};

const formatCardNumber = (value) => {
  const digits = value.replace(/\D/g, '').slice(0, 16);
  if (/^3[47]/.test(digits)) {
    return `${digits.slice(0, 4)} ${digits.slice(4, 10)} ${digits.slice(10, 15)}`.trim();
  }
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
};

const formatExpiry = (value) => {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
};

const formatName = (value) => value.replace(/[^a-zA-Z\s'-]/g, '').slice(0, 40);

// Demo country → payment-method mapping (UI demo only, not provider-verified)
const allowedBrandsFor = () => ['visa', 'mastercard', 'amex'];

function PaymentBrandIcon({ brand }) {
  if (brand === 'mastercard') {
    return (
      <span className="relative block h-8 w-14" aria-hidden="true">
        <span className="absolute left-1 top-0 h-8 w-8 rounded-full bg-[#EB001B]" />
        <span className="absolute left-5 top-0 h-8 w-8 rounded-full bg-[#F79E1B]/95" />
      </span>
    );
  }
  if (brand === 'amex') {
    return <span className="rounded-md bg-[#2E77BC] px-3 py-1.5 text-sm font-black tracking-wide text-white" aria-hidden="true">AMEX</span>;
  }
  return <span className="text-xl font-black italic tracking-tight text-[#1434CB]" aria-hidden="true">VISA</span>;
}

/* ------------------------------------------------------------------ */
/* 3D flip bank card                                                   */
/* ------------------------------------------------------------------ */
const CARD_THEMES = {
  navy: { gradient: 'linear-gradient(135deg,#102B4C 0%,#071B35 50%,#061326 100%)', shadow: 'rgba(7,27,58,0.6)', text: '#fff', sub: 'rgba(255,255,255,0.6)', chip: 'from-[#F5D77E] via-[#D4AF37] to-[#8C6D1F]' },
  silver: { gradient: 'linear-gradient(135deg,#E8ECF1 0%,#C0C7D1 45%,#AEB7C2 100%)', shadow: 'rgba(120,130,145,0.5)', text: '#102B4C', sub: 'rgba(16,43,76,0.55)', chip: 'from-[#F5D77E] via-[#D4AF37] to-[#8C6D1F]' },
  gold: { gradient: 'linear-gradient(135deg,#F0D98C 0%,#D4AF37 50%,#A8842A 100%)', shadow: 'rgba(168,132,42,0.5)', text: '#3A2A05', sub: 'rgba(58,42,5,0.6)', chip: 'from-[#FFF6D8] via-[#E8C766] to-[#B8912F]' },
  black: { gradient: 'linear-gradient(135deg,#2A2D33 0%,#101216 50%,#000 100%)', shadow: 'rgba(0,0,0,0.6)', text: '#E8ECF1', sub: 'rgba(232,236,241,0.55)', chip: 'from-[#C0C7D1] via-[#8A94A3] to-[#5A6472]' },
};

function BankCard({ brand, number, name, expiry, cvv, flipped, onFlip, theme = 'navy' }) {
  const isVisa = brand === 'visa';
  const isAmex = brand === 'amex';
  const t = CARD_THEMES[theme] || CARD_THEMES.navy;
  const brandStyle = { gradient: t.gradient, shadow: t.shadow };
  const ink = t.text;
  const sub = t.sub;
  const chipGrad = t.chip;
  const mono = 'font-mono text-[17px] tracking-[0.16em]';
  const labelCls = 'text-[8px] tracking-[0.2em]';
  const shownNumber = number || (isVisa ? '•••• •••• •••• ••••' : isAmex ? '•••• •••••• •••••' : '0000 0000 0000 0000');
  const shownName = (name || (isVisa ? 'YOUR NAME' : 'SAMPLE DONOR')).toUpperCase();
  const shownExpiry = expiry || (isVisa ? 'MM/YY' : '12/30');
  const shownCvv = cvv || (isAmex ? '••••' : isVisa ? '•••' : '000');
  const goldTextStyle = { color: '#E5C47A', textShadow: '0 1px 0 #70551D, 0 0 8px rgba(229,196,122,.24)' };

  return (
    <div className="mx-auto w-full max-w-sm" style={{ perspective: '1400px' }}>
      <div
        className="relative cursor-pointer"
        style={{
          height: '224px',
          transformStyle: 'preserve-3d',
          transform: `rotateY(${flipped ? 180 : 0}deg)`,
          transition: 'transform 0.7s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
        onClick={onFlip}
        role="button"
        aria-label={flipped ? 'Show card front' : 'Show card back (CVV)'}
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onFlip(); } }}
      >
        {/* FRONT */}
        <div
          className="absolute inset-0 overflow-hidden rounded-2xl p-5 text-white"
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            background: brandStyle.gradient,
            boxShadow: `0 20px 45px -12px ${brandStyle.shadow}, inset 0 1px 0 rgba(255,255,255,0.12)`,
          }}
        >
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
          <div className="relative flex items-start justify-between">
            <div className="relative h-9 w-12 overflow-hidden rounded-md" aria-hidden="true">
              <div className="absolute inset-0 bg-gradient-to-br from-[#F5D77E] via-[#D4AF37] to-[#8C6D1F]" />
              <div className="absolute inset-x-0 top-1/2 h-px bg-[#8C6D1F]/60" />
              <div className="absolute inset-y-0 left-1/2 w-px bg-[#8C6D1F]/60" />
              <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/30 to-transparent" />
            </div>
            <span className={`text-lg font-black italic tracking-[0.08em] ${isVisa || isAmex ? '' : 'text-[15px] not-italic'}`} style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}>
              {isVisa ? 'VISA' : isAmex ? (
                <span className="rounded border-2 border-white/80 px-2 py-1 text-[10px] font-black tracking-[0.08em] text-white">AMERICAN EXPRESS</span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <span className="inline-block h-4 w-4 rounded-full bg-[#EB001B]" />
                  <span className="inline-block h-4 w-4 rounded-full bg-[#F79E1B] mix-blend-screen" />
                </span>
              )}
            </span>
          </div>
          {isAmex && (
            <div className="absolute right-5 top-16 h-12 w-12 rounded-full border border-white/25 bg-white/[0.07]">
              <div className="absolute inset-[7px] flex items-center justify-center rounded-full border border-white/20 text-[8px] font-bold text-white/80">AMEX</div>
            </div>
          )}
          <p className={`relative mt-6 font-mono text-[17px] tracking-[0.16em] ${isVisa || isAmex ? 'text-white/95' : ''}`} style={isVisa || isAmex ? undefined : goldTextStyle}>{shownNumber}</p>
          <div className={`relative mt-5 flex items-end justify-between text-[11px] uppercase tracking-[0.14em] ${isVisa || isAmex ? 'text-white/60' : 'text-[#E5C47A]/75'}`}>
            <div>
              <p className={`text-[8px] tracking-[0.2em] ${isVisa || isAmex ? 'text-white/40' : 'text-[#E5C47A]/60'}`}>Card holder</p>
              <p className={`mt-1 font-semibold normal-case tracking-normal ${isVisa || isAmex ? 'text-white/95' : ''}`} style={isVisa || isAmex ? undefined : goldTextStyle}>{shownName}</p>
            </div>
            <div className="text-right">
              <p className={`text-[8px] tracking-[0.2em] ${isVisa || isAmex ? 'text-white/40' : 'text-[#E5C47A]/60'}`}>Expires</p>
              <p className="mt-1 font-semibold" style={isVisa || isAmex ? undefined : goldTextStyle}>{shownExpiry}</p>
            </div>
          </div>
          {!isVisa && !isAmex && <div className="pointer-events-none absolute bottom-0 left-5 right-5 h-px bg-gradient-to-r from-transparent via-[#E5C47A]/70 to-transparent" aria-hidden="true" />}
          <p className={`relative mt-3 text-[8px] tracking-[0.18em] ${isVisa || isAmex ? 'text-white/30' : 'text-[#E5C47A]/55'}`}>{isVisa ? 'VISA · DEMO' : isAmex ? 'AMERICAN EXPRESS · DEMO' : 'DEMO CARD'}</p>
        </div>

        {/* BACK */}
        <div
          className="absolute inset-0 overflow-hidden rounded-2xl"
          style={{
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
            background: brandStyle.gradient,
            boxShadow: `0 20px 45px -12px ${brandStyle.shadow}, inset 0 1px 0 rgba(255,255,255,0.12)`,
          }}
        >
          {!isVisa && !isAmex && <div className="pointer-events-none absolute inset-0 border border-[#E5C47A]/20" aria-hidden="true" />}
          <div className="mt-6 h-11 w-full bg-[#0A0A0A]" />
          <div className="mx-5 mt-5 flex items-stretch gap-3">
            <div className="flex-1 rounded-md bg-gradient-to-r from-[#FFFDF6] via-[#F2EEE1] to-[#FFFDF6] px-3 py-2">
              <span className="font-mono text-base font-semibold tracking-[0.35em] text-[#111]">{shownCvv}</span>
            </div>
            <div className="w-12 rounded-md bg-gradient-to-br from-white/25 to-white/5" aria-hidden="true" />
          </div>
          <p className="mx-5 mt-3 text-[8px] italic leading-4 text-white/45">
            Demo card preview only — fictional number and CVC. No real payment data is used or stored.
          </p>
          <p className="absolute bottom-3 right-5 text-[8px] tracking-[0.2em] text-white/30">CVV</p>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
export default function DemoCheckout() {
  useDocumentTitle('Secure Checkout — Demo');
  const location = useLocation();
  const navigate = useNavigate();
  const d = location.state || {};

  const [brand, setBrand] = useState('mastercard');
  const [theme, setTheme] = useState('navy');
  const [flipped, setFlipped] = useState(false);
  const [showCvv, setShowCvv] = useState(false);
  const [form, setForm] = useState({ name: '', number: '', expiry: '', cvv: '' });
  const [errors, setErrors] = useState({});
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [demoResult, setDemoResult] = useState(null);

  const amount = d.amount || '0.00';
  const currency = d.currency || 'USD';
  const isIndividual = !!d.donorType && d.donorType !== 'organization';

  const detected = useMemo(() => detectBrand(form.number.replace(/\D/g, '')), [form.number]);

  // Brief front/back showcase when switching card brand.
  useEffect(() => {
    setFlipped(false);
    if (brand === 'amex') setTheme('navy');
    const showBack = window.setTimeout(() => setFlipped(true), 1500);
    const showFront = window.setTimeout(() => setFlipped(false), 4000);
    return () => {
      window.clearTimeout(showBack);
      window.clearTimeout(showFront);
    };
  }, [brand]);

  const update = (key, value) => {
    let v = value;
    if (key === 'name') v = formatName(value);
    if (key === 'number') v = formatCardNumber(value);
    if (key === 'expiry') v = formatExpiry(value);
    if (key === 'cvv') v = value.replace(/\D/g, '').slice(0, brand === 'amex' ? 4 : 3);
    setForm((f) => ({ ...f, [key]: v }));
    setErrors((e) => ({ ...e, [key]: undefined }));
    // Auto-flip: CVV field shows back, front-side fields show front.
    if (key === 'cvv' && v.length > 0) setFlipped(true);
    if (key !== 'cvv') setFlipped(false);
  };

  const validate = () => {
    const e = {};
    if (form.name.trim().length < 2) e.name = 'Enter the cardholder name.';
    const digits = form.number.replace(/\D/g, '');
    if (brand === 'amex') {
      if (!/^3[47]\d{13}$/.test(digits)) e.number = 'Enter all 15 Amex digits.';
    } else if (digits.length !== 16) {
      e.number = 'Enter all 16 digits.';
    }
    if (!/^\d{2}\/\d{2}$/.test(form.expiry)) e.expiry = 'Use MM/YY format.';
    else {
      const [mm, yy] = form.expiry.split('/').map(Number);
      if (mm < 1 || mm > 12) e.expiry = 'Invalid month.';
      else if (yy < new Date().getFullYear() % 100) e.expiry = 'Card is expired.';
    }
    const cvvLength = brand === 'amex' ? 4 : 3;
    if (form.cvv.length !== cvvLength) e.cvv = `Enter the ${cvvLength}-digit CVV.`;
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async () => {
    if (!validate() || submitting) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      const res = await fetch(`${API_BASE_URL}/demo-donations?action=create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          org_name: d.organizationName || `${form.name || 'Demo'} Organization`,
          reg_number: d.regNumber || null,
          contact_name: [d.firstName, d.lastName].filter(Boolean).join(' ') || form.name || null,
          email: d.email || 'demo@example.com',
          phone: d.phone || null,
          country: d.countryCode || null,
          address_line1: d.addressLine1 || null,
          city: d.city || null,
          state_province: d.stateProvince || null,
          postal_code: d.postalCode || null,
          campaign_title: d.campaignTitle || null,
          campaign_id: d.campaignId || null,
          show_publicly: !!d.showPublicly,
          public_name: d.publicName || null,
          amount,
          currency,
          card_brand: brand,
          individual: isIndividual,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Submission failed.');
      if (isIndividual) {
        navigate('/payment-otp', { state: { id: json.data.donation_id, txn: json.data.transaction_id, amount, currency, brand, phone: d.phone || '' } });
        return;
      }
      setDemoResult(json.data);
      setConfirmed(true);
    } catch (e) {
      setSubmitError(e.message || 'Submission failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const brands = allowedBrandsFor(d.countryCode).map((id) => ({ id, name: id === 'visa' ? 'Visa' : id === 'mastercard' ? 'Mastercard' : 'Amex' }));

  // Clear selection if the current brand isn't offered for this country.
  useEffect(() => {
    if (!brands.some((b) => b.id === brand)) setBrand(brands[0]?.id || 'visa');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d.countryCode]);

  const inputCls = 'w-full rounded-xl border border-[#142F50]/20 px-4 py-3 text-sm outline-none transition focus:border-[#315F91] focus:ring-4 focus:ring-[#315F91]/10';

  return (
    <div className="min-h-screen bg-[#F4F7FB] py-8 sm:py-12">
      <div className="mx-auto max-w-5xl px-4">
        <button type="button" onClick={() => navigate(-1)} className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[#0B1F3A] hover:text-[#315F91]">
          <ArrowLeft className="h-4 w-4" /> Back to donation form
        </button>

        <div className="mx-auto max-w-2xl">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="rounded-2xl border border-[#142F50]/15 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#315F91]">Payment method</p>
              {d.country && <p className="text-xs font-semibold text-[#0B1F3A]">{d.country} · {currency}</p>}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3">
              {brands.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    setBrand(b.id);
                    if (b.id === 'amex') setTheme('navy');
                    setForm((current) => ({ ...current, cvv: '' }));
                    setErrors((current) => ({ ...current, cvv: undefined }));
                  }}
                  className={`flex min-h-16 items-center justify-center rounded-xl border-2 px-4 py-4 transition ${brand === b.id ? 'border-[#0B1F3A] bg-[#EAF1F8] ring-2 ring-[#0B1F3A]/20' : 'border-[#142F50]/15 bg-white hover:border-[#315F91]/50'}`}
                  aria-pressed={brand === b.id}
                  aria-label={`Pay with ${b.name}`}
                >
                  <PaymentBrandIcon brand={b.id} />
                </button>
              ))}
            </div>

            <div className="mt-6">
              <BankCard brand={brand} number={form.number} name={form.name} expiry={form.expiry} cvv={form.cvv} flipped={flipped} onFlip={() => setFlipped((f) => !f)} theme={theme} />
              <p className="mt-2 text-center text-xs text-[#315F91]/70">&nbsp;</p>
            </div>

            <div className="mt-6 space-y-4">
              <div>
                <label htmlFor="demo-card-name" className="mb-1.5 block text-sm font-semibold text-[#0B1F3A]">Cardholder name</label>
                <input id="demo-card-name" value={form.name} onChange={(e) => update('name', e.target.value)} onFocus={() => setFlipped(false)} placeholder="Name on card" autoComplete="off" className={inputCls} />
                {errors.name && <p className="mt-1 text-xs text-[#B02A2A]">{errors.name}</p>}
              </div>
              <div>
                <label htmlFor="demo-card-number" className="mb-1.5 block text-sm font-semibold text-[#0B1F3A]">Card number</label>
                <input id="demo-card-number" value={form.number} onChange={(e) => update('number', e.target.value)} onFocus={() => setFlipped(false)} inputMode="numeric" placeholder={brand === 'amex' ? '3714 496353 98431' : '4242 4242 4242 4242'} maxLength={brand === 'amex' ? 17 : 19} autoComplete="off" className={`${inputCls} font-mono tracking-wider`} />
                {errors.number && <p className="mt-1 text-xs text-[#B02A2A]">{errors.number}</p>}
                {detected !== 'unknown' && <p className="mt-1 text-xs font-semibold text-[#315F91]">Detected: {detected === 'visa' ? 'Visa' : detected === 'amex' ? 'American Express' : 'Mastercard'}</p>}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="demo-card-expiry" className="mb-1.5 block text-sm font-semibold text-[#0B1F3A]">Expiry (MM/YY)</label>
                  <input id="demo-card-expiry" value={form.expiry} onChange={(e) => update('expiry', e.target.value)} onFocus={() => setFlipped(false)} inputMode="numeric" placeholder="MM/YY" maxLength={5} autoComplete="off" className={inputCls} />
                  {errors.expiry && <p className="mt-1 text-xs text-[#B02A2A]">{errors.expiry}</p>}
                </div>
                <div>
                  <label htmlFor="demo-card-cvv" className="mb-1.5 block text-sm font-semibold text-[#0B1F3A]">CVV</label>
                  <div className="relative">
                    <input id="demo-card-cvv" type={showCvv ? 'text' : 'password'} value={form.cvv} onChange={(e) => update('cvv', e.target.value)} onFocus={() => setFlipped(true)} onBlur={() => setFlipped(false)} inputMode="numeric" placeholder={brand === 'amex' ? '••••' : '•••'} maxLength={brand === 'amex' ? 4 : 3} autoComplete="off" className={`${inputCls} pr-11`} />
                    <button type="button" onClick={() => setShowCvv((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#315F91] hover:text-[#0B1F3A]" aria-label={showCvv ? 'Hide CVV' : 'Show CVV'}>
                      {showCvv ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {errors.cvv && <p className="mt-1 text-xs text-[#B02A2A]">{errors.cvv}</p>}
                </div>
              </div>
            </div>

            {submitError && <p className="mt-3 text-center text-sm text-[#B02A2A]">{submitError}</p>}
            <button
              type="button"
              onClick={submit}
              disabled={submitting}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B1F3A] px-6 py-4 font-semibold text-white transition hover:bg-[#142F50] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
              {submitting ? 'Submitting…' : isIndividual ? 'Pay Now' : 'Submit for Admin Approval'}
            </button>
          </motion.div>
        </div>
      </div>

      {/* Demo confirmation */}
      {confirmed && demoResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3A]/60 p-4 backdrop-blur-sm">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EAF1F8] text-[#0B1F3A]"><ShieldCheck className="h-7 w-7" /></div>
            <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.2em] text-[#315F91]">DEMO</p>
            <h3 className="mt-1 text-xl font-bold text-[#0B1F3A]">Donation Submitted Successfully!</h3>
            <p className="mt-2 text-sm leading-6 text-[#315F91]">Your demo donation has been submitted for admin approval.</p>
            <dl className="mt-5 space-y-2 rounded-xl bg-[#F8FAFC] p-4 text-left text-sm">
              <div className="flex justify-between"><dt className="text-[#315F91]">Organization</dt><dd className="font-semibold text-[#0B1F3A]">{d.organizationName || '—'}</dd></div>
              <div className="flex justify-between"><dt className="text-[#315F91]">Campaign</dt><dd className="font-semibold text-[#0B1F3A]">{d.campaignTitle || '—'}</dd></div>
              <div className="flex justify-between"><dt className="text-[#315F91]">Donation ID</dt><dd className="font-mono font-semibold text-[#0B1F3A]">{demoResult.donation_id}</dd></div>
              <div className="flex justify-between"><dt className="text-[#315F91]">Transaction ID</dt><dd className="font-mono font-semibold text-[#0B1F3A]">{demoResult.transaction_id}</dd></div>
              <div className="flex justify-between"><dt className="text-[#315F91]">Amount</dt><dd className="font-semibold text-[#0B1F3A]">{formatMoney(demoResult.amount, demoResult.currency)}</dd></div>
              <div className="flex justify-between"><dt className="text-[#315F91]">Submitted</dt><dd className="font-semibold text-[#0B1F3A]">{new Date().toLocaleString()}</dd></div>
              <div className="flex justify-between"><dt className="text-[#315F91]">Status</dt><dd className="font-semibold text-amber-600">{demoResult.status}</dd></div>
            </dl>
            <div className="mt-6 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => navigate('/demo-status')} className="rounded-xl bg-[#0B1F3A] px-5 py-3 text-sm font-semibold text-white hover:bg-[#142F50]">View Donation Details</button>
              <button type="button" onClick={() => { setConfirmed(false); navigate(-1); }} className="rounded-xl border border-[#142F50]/20 px-5 py-3 text-sm font-semibold text-[#0B1F3A] hover:border-[#315F91]">Back</button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
