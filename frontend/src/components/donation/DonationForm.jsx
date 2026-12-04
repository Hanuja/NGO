import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  Building2,
  CreditCard,
  LockKeyhole,
  User,
  Landmark,
} from 'lucide-react';
import CountrySelect from './CountrySelect';
import BankTransferModal from './BankTransferModal';
import CurrencyConversion from './CurrencyConversion';
import {
  getCountry,
  phoneForCountry,
  postalRuleFor,
  regionsFor,
  validatePhone,
  validatePostalCode,
  SUPPORTED_DONATION_COUNTRIES,
} from '../../utils/countries';
import { formatMoney } from '../../utils/format';
import { CURRENCY_NAMES } from '../../constants';
import { donationService } from '../../services/donationService';
import { API_BASE_URL } from '../../services/api';

const INITIAL = {
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  country: '',
  address_line1: '',
  city: '',
  state_province: '',
  postal_code: '',
  donor_type: 'individual',
  organization_name: '',
  organization_registration_number: '',
  is_anonymous: false,
  show_publicly: false,
  public_name: '',
  accept_terms: false,
  message: '',
};

const PRESET_AMOUNTS = [5, 10, 25, 50, 100];

const ZERO_DECIMAL = ['JPY'];

function CheckoutField({ label, name, error, hint, required, className = '', children }) {
  return (
    <div className={className}>
      {label && <label htmlFor={name} className="mb-1.5 block text-sm font-semibold text-[#0B1F3A]">{label} {required && <span className="text-[#315F91]">*</span>}</label>}
      {children}
      {error ? <p id={`${name}-error`} className="mt-1.5 text-sm text-[#315F91]">{error}</p> : hint ? <p className="mt-1.5 text-xs text-[#315F91]">{hint}</p> : null}
    </div>
  );
}

function CheckoutInput({ label, name, error, hint, required, className, ...props }) {
  return (
    <CheckoutField label={label} name={name} error={error} hint={hint} required={required} className={className}>
      <input id={name} name={name} required={required} aria-invalid={!!error} aria-describedby={error ? `${name}-error` : undefined} className={`block w-full rounded-xl border bg-white px-4 py-3 text-[15px] text-[#0B1F3A] outline-none transition placeholder:text-[#315F91]/55 focus:ring-4 ${error ? 'border-[#315F91] focus:ring-[#315F91]/10' : 'border-[#142F50]/20 focus:border-[#315F91] focus:ring-[#315F91]/10'}`} {...props} />
    </CheckoutField>
  );
}

function CheckoutSelect({ label, name, error, hint, required, className, children, ...props }) {
  return (
    <CheckoutField label={label} name={name} error={error} hint={hint} required={required} className={className}>
      <select id={name} name={name} required={required} aria-invalid={!!error} aria-describedby={error ? `${name}-error` : undefined} className="block w-full rounded-xl border border-[#142F50]/20 bg-white px-4 py-3 text-[15px] text-[#0B1F3A] outline-none transition focus:border-[#315F91] focus:ring-4 focus:ring-[#315F91]/10" {...props}>{children}</select>
    </CheckoutField>
  );
}

function SectionTitle({ number, title, description }) {
  return (
    <div className="mb-5 flex items-start gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EAF1F8] text-sm font-bold text-[#0B1F3A]">{number}</span>
      <div><h2 className="text-lg font-semibold text-[#0B1F3A]">{title}</h2>{description && <p className="mt-1 text-sm leading-6 text-[#315F91]">{description}</p>}</div>
    </div>
  );
}

export default function DonationForm({ config, categories = [], campaigns = [], target, onTargetChange }) {
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const settings = config.donation_settings || {};
  const [form, setForm] = useState(INITIAL);
  const [currency, setCurrency] = useState(settings.default_currency || 'LKR');
  const [amount, setAmount] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [donationReference, setDonationReference] = useState(null);
  const [showBankTransferModal, setShowBankTransferModal] = useState(false);

  const [kind, value] = String(target || 'cause:general-fund').split(':');
  const selectedCampaign = useMemo(() => kind === 'campaign' ? campaigns.find((campaign) => String(campaign.id) === value) || null : null, [kind, value, campaigns]);
  const country = getCountry(form.country);
  const paymentCategory = form.country === 'LK' ? 'local' : 'international';
  const regions = useMemo(() => regionsFor(form.country), [form.country]);
  const postal = useMemo(() => postalRuleFor(form.country), [form.country]);
  const [exchangeRate, setExchangeRate] = useState(null);
  const [convertedAmount, setConvertedAmount] = useState(null);

  useEffect(() => {
    if (!form.country) {
      const suggested = config.suggested_country || 'LK';
      setForm((current) => ({ ...current, country: suggested, phone: phoneForCountry(current.phone, '', suggested) }));
    }
  }, [config.suggested_country, form.country]);

  useEffect(() => {
    if (!form.country) return;
    const countryCurrency = getCountry(form.country)?.currency;
    if (countryCurrency && countryCurrency !== currency) setCurrency(countryCurrency);
  }, [form.country, currency]);

  // Fetch exchange rate when currency or campaign changes
  useEffect(() => {
    if (!selectedCampaign?.currency || !currency || !amount) {
      setExchangeRate(null);
      setConvertedAmount(null);
      return;
    }

    const campaignCurrency = selectedCampaign.currency;
    if (currency === campaignCurrency) {
      setExchangeRate(null);
      setConvertedAmount(null);
      return;
    }

    // Fetch exchange rate
    fetch(`${API_BASE_URL}/exchange-rate?from=${currency}&to=${campaignCurrency}&amount=${amount}`)
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setExchangeRate(data.data.rate);
          setConvertedAmount(data.data.converted_amount);
        }
      })
      .catch(err => {
        console.error('Failed to fetch exchange rate:', err);
        setExchangeRate(null);
        setConvertedAmount(null);
      });
  }, [currency, selectedCampaign?.currency, amount]);

  const resetPayment = () => {
    setFormError('');
  };

  const updateField = (key, event) => {
    const nextValue = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setForm((current) => ({ ...current, [key]: nextValue }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    resetPayment();
  };

  const changeCountry = (code) => {
    const countryData = getCountry(code);
    const nextCurrency = countryData?.currency || currency;
    setForm((current) => {
      const nextRegions = regionsFor(code);
      const validRegion = nextRegions.some((region) => region.value === current.state_province || region.name === current.state_province);
      return {
        ...current,
        country: code,
        phone: phoneForCountry(current.phone, current.country, code),
        state_province: nextRegions.length && !validRegion ? '' : current.state_province,
      };
    });
    if (nextCurrency && nextCurrency !== currency) setCurrency(nextCurrency);
    setErrors((current) => ({ ...current, country: undefined, phone: undefined, postal_code: undefined, state_province: undefined }));
    resetPayment();
  };

  const changeTarget = (nextTarget) => {
    onTargetChange?.(nextTarget);
    resetPayment();
  };

  const changeCurrency = (nextCurrency) => {
    setCurrency(nextCurrency);
    setErrors((current) => ({ ...current, currency: undefined }));
    resetPayment();
  };

  const validate = () => {
    const nextErrors = {};
    const amountText = String(amount).trim();
    const amountNumber = Number(amountText);
    const pattern = ZERO_DECIMAL.includes(currency) ? /^\d+$/ : /^\d{1,12}(\.\d{1,2})?$/;
    if (!amountText || !Number.isFinite(amountNumber) || amountNumber <= 0) nextErrors.amount = 'Enter a donation amount.';
    else if (!pattern.test(amountText)) nextErrors.amount = ZERO_DECIMAL.includes(currency) ? 'This currency accepts whole numbers only.' : 'Use up to two decimal places.';
    else if (settings.min_amount && amountNumber < Number(settings.min_amount)) nextErrors.amount = `The minimum donation is ${formatMoney(settings.min_amount, currency)}.`;
    else if (settings.max_amount && amountNumber > Number(settings.max_amount)) nextErrors.amount = `The maximum donation is ${formatMoney(settings.max_amount, currency)}.`;
    if (!form.first_name.trim()) nextErrors.first_name = form.donor_type === 'organization' ? 'Contact first name is required.' : 'First name is required.';
    if (!form.last_name.trim()) nextErrors.last_name = form.donor_type === 'organization' ? 'Contact last name is required.' : 'Last name is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) nextErrors.email = 'Enter a valid email address.';
    if (!form.country) nextErrors.country = 'Select your country.';
    else if (!validatePhone(form.phone, form.country)) nextErrors.phone = `Enter a valid phone number${country?.dialCode ? ` for ${country.name}` : ''}.`;
    if (!form.address_line1.trim()) nextErrors.address_line1 = 'Address line 1 is required.';
    if (!form.city.trim()) nextErrors.city = 'City is required.';
    if (!form.state_province.trim()) nextErrors.state_province = 'State / Province is required.';
    if (form.donor_type === 'organization' && !form.organization_name.trim()) nextErrors.organization_name = 'Organization name is required.';
    if (form.donor_type === 'organization' && !form.organization_registration_number.trim()) nextErrors.organization_registration_number = 'Registration number is required.';
    if (form.donor_type === 'organization' && !form.state_province.trim()) nextErrors.state_province = 'State / Province is required.';
    if (!form.accept_terms) nextErrors.accept_terms = 'You must accept the terms and privacy policy.';
    return nextErrors;
  };

  return (
    <div id="donation-checkout" className="scroll-mt-24 bg-[#F4F7FB] py-8 sm:py-12">
      <div className="container-page">
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="mb-6 flex flex-wrap items-end justify-between gap-4"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#315F91]">Secure guest checkout</p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#07172B] sm:text-4xl">Complete your donation</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#315F91]">No account or password is needed. Your details are used only to process this gift and issue your receipt.</p>
          </div>
          <button type="button" onClick={() => onTargetChange?.('')} className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B1F3A] hover:text-[#315F91]"><ArrowLeft className="h-4 w-4" />Choose another campaign</button>
        </motion.div>

        <div className="grid items-start gap-6">
          <form id="donation-form" onSubmit={(event) => event.preventDefault()} noValidate className="overflow-hidden rounded-[24px] border border-[#142F50]/10 bg-white shadow-[0_24px_60px_-38px_rgba(7,23,43,.4)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#142F50]/10 bg-[#EAF1F8] px-6 py-4 sm:px-8">
              <p className="flex items-center gap-2 text-sm font-semibold text-[#0B1F3A]"><LockKeyhole className="h-4 w-4 text-[#315F91]" />Encrypted & secure</p>
              {config.mode === 'sandbox' && <span className="rounded-full border border-[#315F91]/20 bg-white px-3 py-1 text-xs font-semibold text-[#315F91]">Sandbox mode · test payments only</span>}
            </div>

            <div className="space-y-7 p-6 sm:p-7">
              {formError && <div className="rounded-xl border border-[#315F91]/25 bg-[#EAF1F8] px-4 py-3 text-sm text-[#0B1F3A]" role="alert">{formError}</div>}

              <motion.section
                aria-labelledby="gift-heading"
                initial={reducedMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              >
                <div id="gift-heading"><SectionTitle number="1" title="Choose your gift" description="Select an amount for your donation." /></div>

                {/* Country-driven currency conversion + donor amount (no currency dropdown) */}
                <CurrencyConversion
                  countryCode={form.country}
                  campaignAmount={selectedCampaign?.goal_amount}
                  campaignCurrency={selectedCampaign?.currency || 'LKR'}
                  countryField={(
                    <CountrySelect
                      value={form.country}
                      onChange={changeCountry}
                      error={errors.country}
                      suggested={Boolean(config.suggested_country && config.suggested_country === form.country)}
                      label="Currency"
                      countries={SUPPORTED_DONATION_COUNTRIES}
                    />
                  )}
                  onCurrencyChange={changeCurrency}
                  onAmountChange={(_code, value) => {
                    setAmount(value === '' ? '' : String(value));
                    setErrors((current) => ({ ...current, amount: undefined }));
                    resetPayment();
                  }}
                />

              </motion.section>

              <motion.section
                aria-labelledby="donor-heading"
                className="border-t border-[#142F50]/10 pt-7"
                initial={reducedMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              >
                <div id="donor-heading"><SectionTitle number="2" title={form.donor_type === 'organization' ? 'Organization details' : 'Your information'} description={form.donor_type === 'organization' ? 'Provide your organization registration and contact details for bank-transfer verification and admin review.' : 'We use these details for payment confirmation and your receipt.'} /></div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    { value: 'individual', title: 'Individual Donor', description: 'Give as yourself', icon: User },
                    { value: 'organization', title: 'Organization / Corporate', description: 'Give on behalf of an organization', icon: Building2 },
                  ].map(({ value: type, title, description, icon: Icon }) => {
                    const active = form.donor_type === type;
                    return (
                      <motion.button type="button" key={type} onClick={() => updateField('donor_type', { target: { value: type, type: 'button' } })} whileTap={reducedMotion ? undefined : { scale: 0.985 }} aria-pressed={active} className={`relative rounded-2xl border-2 p-4 text-left transition ${active ? 'border-[#0B1F3A] bg-[#EAF1F8]' : 'border-[#142F50]/15 bg-white hover:border-[#315F91]/50'}`}>
                        <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${active ? 'bg-[#0B1F3A] text-white' : 'bg-[#EAF1F8] text-[#315F91]'}`}><Icon className="h-5 w-5" /></span>
                        <span className="mt-3 block text-sm font-bold text-[#0B1F3A]">{title}</span>
                        <span className="mt-1 block text-xs leading-5 text-[#315F91]">{description}</span>
                        {active && <span className="absolute right-4 top-4 h-2.5 w-2.5 rounded-full bg-[#315F91]" />}
                      </motion.button>
                    );
                  })}
                </div>

                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  {form.donor_type === 'organization' && (
                    <>
                      <CheckoutInput className="sm:col-span-2" label="Organization name" name="organization_name" autoComplete="organization" value={form.organization_name} onChange={(event) => updateField('organization_name', event)} error={errors.organization_name} required />
                      <CheckoutInput className="sm:col-span-2" label="Registration number" name="organization_registration_number" value={form.organization_registration_number} onChange={(event) => updateField('organization_registration_number', event)} error={errors.organization_registration_number} required />
                    </>
                  )}
                  <CheckoutInput label={form.donor_type === 'organization' ? 'Contact first name' : 'First name'} name="first_name" autoComplete="given-name" value={form.first_name} onChange={(event) => updateField('first_name', event)} error={errors.first_name} required />
                  <CheckoutInput label={form.donor_type === 'organization' ? 'Contact last name' : 'Last name'} name="last_name" autoComplete="family-name" value={form.last_name} onChange={(event) => updateField('last_name', event)} error={errors.last_name} required />
                  <CheckoutInput label={form.donor_type === 'organization' ? 'Organization email' : 'Email address'} name="email" type="email" autoComplete="email" value={form.email} onChange={(event) => updateField('email', event)} error={errors.email} hint="Your receipt will be available here." required />
                  <CheckoutInput label={form.donor_type === 'organization' ? 'Organization phone' : 'Mobile number'} name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={(event) => updateField('phone', event)} error={errors.phone} hint={country?.dialCode ? `${country.name} calling code: ${country.dialCode}` : 'Include your country calling code.'} required />
                  <CheckoutInput className="sm:col-span-2" label="Address line 1" name="address_line1" autoComplete="address-line1" value={form.address_line1} onChange={(event) => updateField('address_line1', event)} error={errors.address_line1} required />
                  <CheckoutInput label="City" name="city" autoComplete="address-level2" value={form.city} onChange={(event) => updateField('city', event)} error={errors.city} required />
                  <CheckoutInput label="State / Province" name="state_province" autoComplete="address-level1" value={form.state_province} onChange={(event) => updateField('state_province', event)} error={errors.state_province} required={form.donor_type === 'organization'} />
                </div>

                <div className="mt-6">
                  <label className="mb-1.5 block text-sm font-semibold text-[#0B1F3A]">Donation message (optional)</label>
                  <textarea
                    name="message"
                    rows={3}
                    maxLength={1000}
                    value={form.message}
                    onChange={(event) => updateField('message', event)}
                    placeholder="Share a message with the team (optional)"
                    className="block w-full rounded-xl border border-[#142F50]/20 bg-white px-4 py-3 text-[15px] text-[#0B1F3A] outline-none transition placeholder:text-[#315F91]/55 focus:border-[#315F91] focus:ring-4 focus:ring-[#315F91]/10"
                  />
                </div>

                <div className="mt-6 space-y-3">
                  <label className="flex cursor-pointer items-start gap-3 text-sm text-[#315F91]">
                    <input
                      type="checkbox"
                      name="is_anonymous"
                      checked={form.is_anonymous}
                      onChange={(e) => {
                        setForm((current) => ({ ...current, is_anonymous: e.target.checked }));
                        setErrors((current) => ({ ...current, is_anonymous: undefined }));
                        resetPayment();
                      }}
                      className="mt-0.5 h-5 w-5 shrink-0 rounded border-[#142F50]/30 accent-[#0B1F3A]"
                    />
                    <span>Make my donation anonymous on public campaign pages.</span>
                  </label>
                  <label className="flex cursor-pointer items-start gap-3 text-sm text-[#315F91]">
                    <input
                      type="checkbox"
                      name="show_publicly"
                      checked={form.show_publicly}
                      onChange={(e) => {
                        setForm((current) => ({ ...current, show_publicly: e.target.checked }));
                        setErrors((current) => ({ ...current, show_publicly: undefined }));
                      }}
                      className="mt-0.5 h-5 w-5 shrink-0 rounded border-[#142F50]/30 accent-[#0B1F3A]"
                    />
                    <span>
                      Display my donation on the campaign page.
                      <span className="mt-0.5 block text-xs text-[#315F91]/80">I agree to publicly display my donor name, campaign name and donation amount on the NGO website.</span>
                    </span>
                  </label>
                  {form.show_publicly && (
                    <div className="ml-8">
                      <label htmlFor="public_name" className="mb-1 block text-xs font-semibold text-[#0B1F3A]">Public display name <span className="font-normal text-[#315F91]">(leave blank for Anonymous)</span></label>
                      <input
                        id="public_name"
                        name="public_name"
                        type="text"
                        maxLength={120}
                        value={form.public_name}
                        onChange={(e) => setForm((current) => ({ ...current, public_name: e.target.value }))}
                        placeholder="Anonymous"
                        className="w-full rounded-xl border border-[#142F50]/20 bg-white px-4 py-2.5 text-sm text-[#0B1F3A] outline-none transition placeholder:text-[#315F91]/55 focus:border-[#315F91] focus:ring-4 focus:ring-[#315F91]/10"
                      />
                    </div>
                  )}
                  <label className="flex cursor-pointer items-start gap-3 text-sm text-[#315F91]">
                    <input
                      type="checkbox"
                      name="accept_terms"
                      checked={form.accept_terms}
                      onChange={(e) => {
                        setForm((current) => ({ ...current, accept_terms: e.target.checked }));
                        setErrors((current) => ({ ...current, accept_terms: undefined }));
                        resetPayment();
                      }}
                      className="mt-0.5 h-5 w-5 shrink-0 rounded border-[#142F50]/30 accent-[#0B1F3A]"
                    />
                    <span>I agree to the <a href="/terms" target="_blank" rel="noreferrer" className="font-semibold text-[#0B1F3A] underline">terms</a> and <a href="/privacy-policy" target="_blank" rel="noreferrer" className="font-semibold text-[#0B1F3A] underline">privacy policy</a>. <span className="text-[#315F91]">*</span></span>
                  </label>
                  {errors.accept_terms && <p className="text-sm text-[#315F91]">{errors.accept_terms}</p>}
                </div>
              </motion.section>

              <motion.section
                id="secure-payment"
                aria-labelledby="payment-heading"
                className="scroll-mt-28 border-t border-[#142F50]/10 pt-7"
                initial={reducedMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.5, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
              >
                <div id="payment-heading"><SectionTitle number="3" title="Bank transfer" description="Complete your transfer, then upload the receipt for verification." /></div>

                {/* Payment Method Selection Cards */}
                <div className="mb-6 grid gap-6">
                  <motion.button
                    type="button"
                    data-payment-method="online"
                    onClick={() => {
                      setErrors({});
                      setFormError('');
                      const nextErrors = validate();
                      if (Object.keys(nextErrors).length) {
                        setErrors(nextErrors);
                        setFormError('Please correct the highlighted fields.');
                        document.getElementById('donation-checkout')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
                        return;
                      }
                      navigate('/checkout-demo', {
                        state: {
                          amount: String(amount).trim(),
                          currency,
                          campaignTitle: selectedCampaign?.title || (kind === 'cause' ? String(kind).replace(/-/g, ' ') : 'Your donation'),
                          campaignImage: selectedCampaign?.image_url || selectedCampaign?.image || null,
                          firstName: form.first_name.trim(),
                          lastName: form.last_name.trim(),
                          donorName: [form.first_name, form.last_name].filter(Boolean).join(' '),
                          organizationName: form.donor_type === 'organization' ? form.organization_name.trim() : null,
                          regNumber: form.donor_type === 'organization' ? form.organization_registration_number.trim() || null : null,
                          email: form.email.trim(),
                          phone: form.phone.trim(),
                          country: getCountry(form.country)?.name || form.country,
                          countryCode: form.country,
                          donorType: form.donor_type,
                          campaignId: kind === 'campaign' ? Number(value) : null,
                          addressLine1: form.address_line1.trim(),
                          city: form.city.trim(),
                          stateProvince: form.state_province.trim() || null,
                          postalCode: form.postal_code.trim() || null,
                          showPublicly: !!form.show_publicly,
                          publicName: form.show_publicly ? (form.public_name.trim() || 'Anonymous') : null,
                        },
                      });
                    }}
                    className="group relative rounded-2xl border-2 border-[#101D35]/20 bg-white p-6 text-left transition-all duration-300 hover:border-[#101D35] hover:shadow-lg"
                    whileHover={{ y: -5, scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#101D35] text-white">
                        <CreditCard className="h-6 w-6" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h3 className="font-semibold text-[#101D35]">Online Payment</h3>
                          <span className="rounded-md bg-[#EAF1F8] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#315F91]">Visa · Mastercard</span>
                        </div>
                        <p className="mt-2 text-sm leading-6 text-[#101D35]/70">
                          Pay securely online with Visa or Mastercard.
                        </p>
                      </div>
                    </div>
                  </motion.button>

                  {/* Upload Receipt Card */}
                  <motion.button
                    type="button"
                    data-payment-method="receipt"
                    onClick={async () => {
                      setErrors({});
                      setFormError('');
                      const nextErrors = validate();
                      if (Object.keys(nextErrors).length) {
                        setErrors(nextErrors);
                        setFormError('Please correct the highlighted fields.');
                        document.getElementById('donation-checkout')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
                        return;
                      }
                      const payload = {
                        ...form,
                        first_name: form.first_name.trim(),
                        last_name: form.last_name.trim(),
                        email: form.email.trim(),
                        phone: form.phone.trim(),
                        address_line1: form.address_line1.trim(),
                        city: form.city.trim(),
                        state_province: form.state_province.trim() || null,
                        postal_code: form.postal_code.trim() || null,
                        organization_name: form.donor_type === 'organization' ? form.organization_name.trim() : null,
                        organization_registration_number: form.donor_type === 'organization' ? form.organization_registration_number.trim() || null : null,
                        amount: String(amount).trim(),
                        currency,
                        frequency: 'one_time',
                        campaign_id: kind === 'campaign' ? Number(value) : null,
                        category: kind === 'cause' ? value : null,
                        payment_method: 'physical_bank_transfer',
                        accept_terms: form.accept_terms === true, // Ensure boolean
                        is_anonymous: form.is_anonymous === true, // Ensure boolean
                        message: form.message?.trim() || null,
                        create_session: false,
                      };
                      setSubmitting(true);
                      try {
                        const response = await donationService.create(payload);
                        const data = response.data;
                        sessionStorage.setItem('cp_last_donation', data.reference);
                        setDonationReference(data.reference);
                        setShowBankTransferModal(true);
                        setSubmitting(false);
                      } catch (error) {
                        setErrors(error.errors || {});
                        setFormError(error.message || 'Failed to create donation. Please try again.');
                        setSubmitting(false);
                      }
                    }}
                    className="group relative rounded-2xl border-2 border-[#101D35]/20 bg-white p-6 text-left transition-all duration-300 hover:border-[#101D35] hover:shadow-lg"
                    whileHover={{ y: -5, scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#101D35] text-white">
                        <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <h3 className="font-semibold text-[#101D35]">Upload Receipt</h3>
                          <svg className="h-5 w-5 text-[#101D35] transition-transform duration-300 group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                        <p className="mt-2 text-sm leading-6 text-[#101D35]/70">
                          Transfer money to our bank account and upload your receipt for verification.
                        </p>
                      </div>
                    </div>
                  </motion.button>
                </div>

                {/* Payment Info Box */}
                <div className="rounded-2xl border border-[#101D35]/10 bg-[#F5F8FC] p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF1F8] text-[#101D35]">
                      {paymentCategory === 'local' ? (
                        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                        </svg>
                      ) : (
                        <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                        </svg>
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-[#101D35]">Receipt verification</p>
                      <p className="mt-1 text-sm text-[#101D35]/70">Your donation stays pending until an administrator verifies the transfer.</p>
                    </div>
                  </div>
                  {errors.payment && <p className="mt-3 text-sm text-[#101D35]/70">{errors.payment}</p>}
                </div>

                {/* Security Note */}
                <p className="mt-3 flex items-center justify-center gap-2 text-center text-xs leading-5 text-[#101D35]/70">
                  <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                  Bank details and receipt upload appear after you submit your donation information.
                </p>

              </motion.section>
            </div>
          </form>
        </div>
      </div>

      {/* Bank Transfer Modal */}
      <BankTransferModal
        isOpen={showBankTransferModal}
        onClose={() => setShowBankTransferModal(false)}
        onViewStatus={() => {
          setShowBankTransferModal(false);
          navigate(`/donation-success?reference=${encodeURIComponent(donationReference || '')}`);
        }}
        donationId={donationReference}
        amount={amount}
        currency={currency}
      />
    </div>
  );
}
