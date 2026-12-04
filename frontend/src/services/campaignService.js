import { get } from './api';

export const campaignService = {
  list: (params) => get('/campaigns', params),
  get: (idOrSlug) => get('/campaigns/show', /^\d+$/.test(String(idOrSlug)) ? { id: idOrSlug } : { slug: idOrSlug }),
  categories: () => get('/categories', { per_page: 50 }),
};
