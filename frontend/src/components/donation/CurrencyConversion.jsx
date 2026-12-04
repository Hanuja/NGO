import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { RefreshCw } from 'lucide-react';
import { API_BASE_URL } from '../../services/api';
import { currencyDisplaySymbol, getCountry, getCurrency } from '../../utils/countries';

/** USD preset amounts offered as quick-select buttons. */
const PRESET_USD = [10, 25, 50, 100, 500];

function fmt(amount, code) {
  const meta = getCurrency(code);
  const decimals = meta?.decimalPlaces ?? 2;
  const sym = currencyDisplaySymbol(code);
  const num = Number(amount || 0).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return `${sym}${num} ${code}`;
}

/**
 * Country-driven donation amount section.
 * - Country selection determines the display currency (no currency dropdown).
 * - The converted campaign amount is shown read-only.
 * - The donor enters their own amount — never pre-filled from the conversion.
 */
export default function CurrencyConversion({ countryCode, campaignAmount, campaignCurrency = 'LKR', countryField, onCurrencyChange, onAmountChange }) {
  const country = getCountry(countryCode);
  const targetCurrency = country?.currency || 'USD';

  const [usdRate, setUsdRate] = useState(null);
  const [campaignRate, setCampaignRate] = useState(null);
  const [convertedCampaignAmount, setConvertedCampaignAmount] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [presetRateError, setPresetRateError] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);

  // Donor amount state — intentionally empty until the donor chooses/types.
  const [donation, setDonation] = useState('');
  const [activePreset, setActivePreset] = useState(null);
  const inputRef = useRef(null);
  const timerRef = useRef(null);

  // Keep parent currency state in sync with the selected country.
  useEffect(() => {
    if (targetCurrency) onCurrencyChange?.(targetCurrency);
  }, [targetCurrency]); // eslint-disable-line react-hooks/exhaustive-deps

  // USD-denominated presets are converted independently from the campaign's base amount.
  useEffect(() => {
    setUsdRate(null);
    setPresetRateError('');
    if (!targetCurrency || targetCurrency === 'USD') {
      return undefined;
    }
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/exchange-rate?from=USD&to=${encodeURIComponent(targetCurrency)}&amount=1`);
        if (!res.ok) throw new Error(`Exchange-rate service returned ${res.status}.`);
        const data = await res.json();
        if (cancelled) return;
        if (data.success && data.data?.rate) {
          setUsdRate(Number(data.data.rate));
        } else throw new Error(data.message || 'Exchange rate unavailable.');
      } catch (loadError) {
        if (!cancelled) {
          setUsdRate(null);
          setPresetRateError('Quick-select amounts are temporarily unavailable. You can still enter a custom amount.');
          console.error('Failed to fetch USD exchange rate:', loadError);
        }
      }
    };
    load();
    return () => { cancelled = true; };
  }, [targetCurrency]);

  // Convert the selected campaign's original target amount without changing its base value.
  useEffect(() => {
    const baseAmount = Number(campaignAmount);
    if (!Number.isFinite(baseAmount) || baseAmount <= 0) {
      setCampaignRate(null);
      setConvertedCampaignAmount(null);
      setError('');
      setLoading(false);
      return undefined;
    }
    if (campaignCurrency === targetCurrency) {
      setCampaignRate(1);
      setConvertedCampaignAmount(baseAmount);
      setError('');
      setLoading(false);
      setUpdatedAt(null);
      return undefined;
    }

    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError('');
      setCampaignRate(null);
      setConvertedCampaignAmount(null);
      setUpdatedAt(null);
      try {
        const params = new URLSearchParams({
          from: campaignCurrency,
          to: targetCurrency,
          amount: String(baseAmount),
        });
        const res = await fetch(`${API_BASE_URL}/exchange-rate?${params}`);
        if (!res.ok) throw new Error(`Exchange-rate service returned ${res.status}.`);
        const data = await res.json();
        if (cancelled) return;
        if (!data.success || !Number.isFinite(Number(data.data?.rate)) || !Number.isFinite(Number(data.data?.converted_amount))) {
          throw new Error(data.message || 'Exchange rate unavailable.');
        }
        setCampaignRate(Number(data.data.rate));
        setConvertedCampaignAmount(Number(data.data.converted_amount));
        setUpdatedAt(data.data.timestamp ? new Date(data.data.timestamp) : new Date());
      } catch (loadError) {
        if (!cancelled) {
          setCampaignRate(null);
          setConvertedCampaignAmount(null);
          setError(loadError.message || 'Could not fetch exchange rate.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    timerRef.current = setInterval(load, 10 * 60 * 1000);
    return () => {
      cancelled = true;
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [campaignAmount, campaignCurrency, targetCurrency]);

  // Reset donor amount whenever the country/currency changes.
  useEffect(() => {
    setDonation('');
    setActivePreset(null);
    onAmountChange?.(targetCurrency, '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetCurrency]);

  const applyAmount = (value) => {
    setDonation(value);
    onAmountChange?.(targetCurrency, value === '' ? '' : Number(value));
  };

  const pickPreset = (usd) => {
    const local = targetCurrency === 'USD' ? usd : (usdRate ? usd * usdRate : null);
    if (local === null) return;
    const v = local.toFixed(2);
    setActivePreset(usd);
    applyAmount(v);
  };

  const donorNum = donation === '' ? NaN : Number(donation);
  const belowMin = Number.isFinite(donorNum) && donorNum > 0 && donorNum < 1;
  const aboveMax = Number.isFinite(donorNum) && donorNum > 100000;

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-5 rounded-2xl border border-[#142F50]/15 bg-white p-4 shadow-sm sm:p-5">
      {/* Country-driven currency label */}
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-[#0B1F3A]">
          {country ? <><span aria-hidden="true">{country.flag}</span> {country.name}</> : 'Select a country'}
          <span className="ml-2 rounded-md bg-[#B02A2A]/10 px-2 py-0.5 text-xs font-bold text-[#B02A2A]">{targetCurrency}</span>
        </p>
        {loading && <RefreshCw className="h-4 w-4 animate-spin text-[#B02A2A]" />}
      </div>

      {/* Read-only converted campaign amount */}
      {Number(campaignAmount) > 0 && (
        <div className="mt-3">
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#315F91]">Campaign target in {targetCurrency}</label>
          <div className="rounded-xl border border-[#0B1F3A] bg-[#0B1F3A] px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="text-xl font-bold tabular-nums text-white" aria-live="polite">
                {loading ? 'Updating…' : convertedCampaignAmount !== null ? fmt(convertedCampaignAmount, targetCurrency) : '—'}
              </span>
              {loading && <RefreshCw className="h-4 w-4 animate-spin text-white/70" aria-label="Updating exchange rate" />}
            </div>
            <p className="mt-1 text-xs text-white/60">
              Original campaign target: {fmt(campaignAmount, campaignCurrency)}
              {campaignRate && campaignCurrency !== targetCurrency ? ` · 1 ${campaignCurrency} = ${campaignRate.toLocaleString('en-US', { maximumFractionDigits: 4 })} ${targetCurrency}` : ''}
              {updatedAt ? ` · Updated ${updatedAt.toLocaleTimeString()}` : ''}
            </p>
            {error && <p className="mt-1.5 text-xs text-red-300" role="status">{error}</p>}
          </div>
        </div>
      )}

      {/* Donor amount — quick presets + custom input */}
      <div className="mt-4">
        <div className="grid min-w-0 grid-cols-1 items-end gap-4 min-[360px]:grid-cols-2">
          {countryField}
          <div className="min-w-0">
            <label htmlFor="donation-amount" className="mb-1.5 block text-sm font-semibold text-[#0B1F3A]">Donation amount</label>
            <div className="relative">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-white">{currencyDisplaySymbol(targetCurrency)}</span>
              <input
                ref={inputRef}
                id="donation-amount"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={donation}
                onChange={(e) => {
                  const raw = e.target.value.replace(/,/g, '');
                  if (raw === '' || /^\d*\.?\d*$/.test(raw)) {
                    setDonation(raw);
                    setActivePreset(null);
                    onAmountChange?.(targetCurrency, raw === '' ? '' : Number(raw));
                  }
                }}
                className="w-full rounded-xl border-2 border-[#0B1F3A] bg-[#0B1F3A] py-3.5 pl-12 pr-20 text-xl font-bold tabular-nums text-white outline-none transition placeholder:font-normal placeholder:text-white/40 focus:border-[#315F91] focus:ring-4 focus:ring-[#315F91]/30"
                aria-label={`Donation amount in ${targetCurrency}`}
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 rounded-md bg-white/10 px-2 py-0.5 text-xs font-bold text-white">{targetCurrency}</span>
            </div>
          </div>
        </div>

        {belowMin && <p className="mt-1.5 text-xs font-semibold text-[#B02A2A]">Minimum donation is {fmt(1, targetCurrency)} (USD 1 equivalent).</p>}
        {aboveMax && <p className="mt-1.5 text-xs font-semibold text-[#B02A2A]">Maximum donation is {fmt(100000, targetCurrency)} (USD 100,000). For larger amounts please contact us.</p>}
      </div>

    </motion.div>
  );
}
