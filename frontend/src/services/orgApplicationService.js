import { get, post } from './api';

export const orgApplicationService = {
  /** Submit a new organization registration application. */
  submit: (payload) => post('/organization-applications/submit', payload),
  /** Check approval status by applicant email or application ref. */
  status: ({ email, ref } = {}) => get('/organization-applications/status', { email, ref }),
};
