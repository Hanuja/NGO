import { get } from './api';

export const newsService = {
  list: (params) => get('/news', params),
  get: (slug) => get('/news/show', { slug }),
};

export const impactService = {
  list: (params) => get('/impact', params),
  get: (slug) => get('/impact/show', { slug }),
  testimonials: () => get('/testimonials', { per_page: 12 }),
};
