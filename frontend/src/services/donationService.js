import { get, post, API_BASE_URL } from './api';

export const donationService = {
  /** Gateway capabilities: supported currencies, methods, recurring support, presets. */
  config: () => get('/payments/config'),
  /** Creates a pending donation server-side and returns the hosted checkout URL. */
  create: (payload) => post('/donations/create', payload),
  /** Status as confirmed by the payment provider (webhook / server-to-server check). */
  verify: (reference) => get('/payments/verify-payment', { reference }),
  retry: (reference) => post('/payments/create-session', { reference }),
  receiptUrl: (reference) => `${API_BASE_URL}/donations/receipt?reference=${encodeURIComponent(reference)}`,
};

/** Organisation donation/bank details published by an administrator (null until published). */
export const organizationService = {
  donationDetails: () => get('/organization/donation-details'),
};
