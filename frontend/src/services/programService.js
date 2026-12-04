import { get } from './api';

export const programService = {
  list: (params) => get('/programs', params),
  get: (idOrSlug) => get('/programs/show', /^\d+$/.test(String(idOrSlug)) ? { id: idOrSlug } : { slug: idOrSlug }),
};
