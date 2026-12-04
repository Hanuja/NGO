import { get, download } from './api';

export const reportService = {
  donations: (params) => get('/reports/donations', params),
  campaigns: () => get('/reports/campaigns'),
  monthly: (params) => get('/reports/monthly', params),
  export: (type, params, format) => download(`/reports/${type}`, { ...params, format }, `${type}-report.${format}`),
};
