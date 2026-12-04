/** Parse PostgreSQL timestamps ("2026-11-27 10:30:05.12+00") safely in every browser. */
export const parseDate = (value) => {
  if (!value) return null;
  if (value instanceof Date) return value;
  let s = String(value).trim().replace(' ', 'T');
  s = s.replace(/([+-]\d{2})$/, '$1:00');
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
};

export const formatDate = (value, opts = { day: 'numeric', month: 'short', year: 'numeric' }) => {
  const d = parseDate(value);
  return d ? d.toLocaleDateString('en-GB', opts) : '';
};

const ZERO_DECIMAL = ['JPY'];

export const formatMoney = (amount, currency = 'USD', { compact = false } = {}) => {
  const n = Number(amount || 0);
  const digits = ZERO_DECIMAL.includes(currency) ? 0 : n % 1 === 0 ? 0 : 2;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      notation: compact ? 'compact' : 'standard',
      minimumFractionDigits: compact ? 0 : digits,
      maximumFractionDigits: compact ? 1 : ZERO_DECIMAL.includes(currency) ? 0 : 2,
    }).format(n);
  } catch {
    return `${currency} ${n.toLocaleString()}`;
  }
};

export const formatNumber = (n) => Number(n || 0).toLocaleString('en-US');

export const truncate = (text, length = 140) => {
  if (!text) return '';
  return text.length > length ? `${text.slice(0, length).trimEnd()}…` : text;
};

/** Split plain text into paragraphs for rendering (content is stored as plain text). */
export const paragraphs = (text) => (text ? String(text).split(/\n{2,}|\r\n\r\n/).map((p) => p.trim()).filter(Boolean) : []);

export const daysLeft = (endDate) => {
  const d = parseDate(endDate);
  if (!d) return null;
  const diff = Math.ceil((d.getTime() - Date.now()) / 86400000);
  return diff;
};

/** "LKR 750,000.00" — currency code plus amount with exactly two decimals. */
export const formatAmount = (amount, currency = 'LKR') =>
  `${currency} ${Number(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
