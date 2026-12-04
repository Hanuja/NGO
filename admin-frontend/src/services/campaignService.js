import { get, post } from './api';
import { crud } from './crudService';

export const campaignService = {
  ...crud('campaigns'),
  restore: (id) => post(`/campaigns/restore?id=${id}`),
  summary: (id) => get('/campaigns/summary', { id }),
  dashboard: () => get('/dashboard/campaigns'),
};
