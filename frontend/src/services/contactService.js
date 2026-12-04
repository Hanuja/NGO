import { get, post } from './api';

export const contactService = {
  send: (payload) => post('/contact/create', payload),
  subscribe: (payload) => post('/newsletter/subscribe', payload),
};

export const siteService = {
  settings: () => get('/settings'),
  stats: () => get('/stats'),
};
