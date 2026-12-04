import { get, post, put, del } from './api';

/** Standard CRUD endpoints for a content resource (/{name}, /{name}/create, ...). */
export const crud = (name) => ({
  list: (params) => get(`/${name}`, params),
  get: (id) => get(`/${name}/show`, { id }),
  create: (data) => post(`/${name}/create`, data),
  update: (id, data) => put(`/${name}/update`, data, { id }),
  remove: (id) => del(`/${name}/delete`, { id }),
});

export const programService = crud('programs');
export const newsService = crud('news');
export const impactService = crud('impact');
export const testimonialService = crud('testimonials');
export const categoryService = crud('categories');

export const adminService = {
  list: () => get('/admins'),
  create: (data) => post('/admins/create', data),
  update: (id, data) => put('/admins/update', data, { id }),
  remove: (id) => del('/admins/delete', { id }),
};

export const messageService = {
  list: (params) => get('/contact/messages', params),
  update: (id, data) => put('/contact/update', data, { id }),
  remove: (id) => del('/contact/delete', { id }),
};

export const newsletterService = {
  list: (params) => get('/newsletter', params),
  update: (id, data) => put('/newsletter/update', data, { id }),
  remove: (id) => del('/newsletter/delete', { id }),
};

export const settingsService = {
  all: () => get('/settings', { all: 1 }),
  save: (settings) => put('/settings/update', { settings }),
  auditLogs: (params) => get('/audit-logs', params),
};

export const uploadImage = (file, type) => {
  const form = new FormData();
  form.append('file', file);
  form.append('type', type);
  return post('/uploads/image', form);
};
