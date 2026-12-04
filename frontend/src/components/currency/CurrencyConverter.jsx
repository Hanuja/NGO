import { useEffect, useState } from 'react';
import { ArrowRightLeft, Copy, Check, Loader2 } from 'lucide-react';
import CurrencySelect from '../common/CurrencySelect';
import ExchangeRateInfo from '../common/ExchangeRateInfo';
import { currencyService } from '../../services/currencyService';

export default function CurrencyConverter() {
  const [currencies, setCurrencies] = useState([]);
  const [from, setFrom] = useState('LKR');
  const [to, setTo] = useState('USD');
  const [amount, setAmount] = useState('10000');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadCurrencies();
  }, []);

  const loadCurrencies = async () => {
    try {
      const res = await currencyService.getCurrencies();
      setCurrencies(res.data || []);
    } catch (err) {
      setError('Failed to load currencies');
    }
  };

  const convert = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      setError('Please enter a valid amount');
      return;
    }
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await currencyService.convert(from, to, amount);
      setResult(res.data);
    } catch (err) {
      setError(err.message || 'Conversion failed');
    } finally {
      setLoading(false);
    }
  };

  const swap = () => {
    setFrom(to);
    setTo(from);
    setResult(null);
  };

  const copyResult = () => {
    if (result) {
      navigator.clipboard.writeText(result.converted_amount.toFixed(2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const formatNumber = (num, code) => {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  };

  const popularPairs = [
    { from: 'LKR', to: 'USD' },
    { from: 'LKR', to: 'EUR' },
    { from: 'LKR', to: 'GBP' },
    { from: 'USD', to: 'LKR' },
    { from: 'INR', to: 'LKR' },
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <div className="text-center mb-10">
        <h1 className="text-3xl font-bold text-ink sm:text-4xl">Currency Converter</h1>
        <p className="mt-3 text-lg text-muted">
          Convert currencies between countries using the latest available exchange rates.
        </p>
      </div>

      <div className="card p-6 sm:p-8">
        {error && (
          <div className="mb-6 rounded-xl bg-care-red/10 px-4 py-3 text-sm text-care-red" role="alert">
            {error}
          </div>
        )}

        <div className="grid gap-6 sm:grid-cols-2">
          {/* From Currency */}
          <div>
            <CurrencySelect
              label="From"
              value={from}
              onChange={setFrom}
              currencies={currencies}
            />
            <div className="mt-3">
              <label className="label">Amount</label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="input"
                placeholder="Enter amount"
                min="0"
                step="any"
              />
            </div>
          </div>

          {/* Swap Button */}
          <div className="flex items-center justify-center sm:col-span-2">
            <button
              type="button"
              onClick={swap}
              className="rounded-full border border-navy-200 bg-white p-3 text-navy hover:bg-sky/60 transition-colors"
              aria-label="Swap currencies"
            >
              <ArrowRightLeft className="h-5 w-5" />
            </button>
          </div>

          {/* To Currency */}
          <div>
            <CurrencySelect
              label="To"
              value={to}
              onChange={setTo}
              currencies={currencies}
            />
            {result && (
              <div className="mt-3">
                <label className="label">Converted Amount</label>
                <div className="input flex items-center justify-between bg-sky/60">
                  <span className="text-2xl font-bold text-ink">
                    {formatNumber(result.converted_amount, to)}
                  </span>
                  <button
                    type="button"
                    onClick={copyResult}
                    className="rounded-lg p-2 text-muted hover:text-ink transition-colors"
                    aria-label="Copy amount"
                  >
                    {copied ? <Check className="h-4 w-4 text-care-green" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Convert Button */}
        <button
          type="button"
          onClick={convert}
          disabled={loading || !amount}
          className="mt-6 w-full rounded-xl bg-navy py-3.5 font-semibold text-white transition-colors hover:bg-royal disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Converting...
            </span>
          ) : (
            'Convert'
          )}
        </button>

        {/* Exchange Rate Info */}
        {result && (
          <div className="mt-6">
            <ExchangeRateInfo
              rate={result.exchange_rate}
              rateDate={result.rate_date}
              fetchedAt={result.fetched_at}
              source={result.source}
            />
          </div>
        )}

        {/* Popular Pairs */}
        <div className="mt-8">
          <p className="text-sm font-semibold text-muted mb-3">Popular Conversions</p>
          <div className="flex flex-wrap gap-2">
            {popularPairs.map((pair) => (
              <button
                key={`${pair.from}-${pair.to}`}
                type="button"
                onClick={() => {
                  setFrom(pair.from);
                  setTo(pair.to);
                  setResult(null);
                }}
                className="rounded-full border border-navy-200 bg-white px-3 py-1.5 text-sm font-medium text-ink hover:bg-sky/60 transition-colors"
              >
                {pair.from} → {pair.to}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Disclaimer */}
      <p className="mt-6 text-center text-xs text-muted">
        Exchange rates provided by Frankfurter API. Rates are reference rates and may differ from actual bank or remittance rates.
      </p>
    </div>
  );
}
