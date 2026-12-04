import { post } from './api';

export const volunteerService = {
  apply: (payload) => post('/volunteers/create', payload),
};
