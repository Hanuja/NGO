import { get, put, del, download } from './api';

export const volunteerService = {
  list: (params) => get('/volunteers', params),
  update: (id, data) => put('/volunteers/update', data, { id }),
  remove: (id) => del('/volunteers/delete', { id }),
  exportCsv: (params) => download('/volunteers', { ...params, format: 'csv' }, 'volunteers.csv'),
};
