import { get } from './api';

export const currencyService = {
  getCurrencies: () => get('/currencies'),
  getExchangeRate: (base, quote) => get('/exchange-rate', { base, quote }),
  convert: (from, to, amount) => get('/convert', { from, to, amount }),
  getHistory: () => get('/conversion-history'),
};
