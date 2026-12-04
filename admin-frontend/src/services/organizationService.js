import { get, put } from './api';

/** Organisation payment details (settings permission). */
export const organizationService = {
  get: () => get('/organization'),
  save: (data) => put('/organization/update', data),
};
