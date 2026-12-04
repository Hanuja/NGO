import { get } from './api';

export const dashboardService = {
  statistics: () => get('/dashboard/statistics'),
  recent: (limit = 8) => get('/dashboard/recent-donations', { limit }),
  charts: () => get('/dashboard/charts'),
};
