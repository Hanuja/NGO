import { get, post, download } from './api';

export const donationService = {
  list: (params) => get('/donations', params),
  get: (id) => get('/donations/show', { id }),
  refund: (id, data) => post(`/donations/refund?id=${id}`, data),
  resendReceipt: (id) => post(`/donations/resend-receipt?id=${id}`),
  receipt: (id) => download('/donations/receipt', { id }, `receipt-${id}.pdf`),
  exportCsv: (params) => download('/donations', { ...params, format: 'csv' }, 'donations.csv'),
};
