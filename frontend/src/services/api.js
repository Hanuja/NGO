import axios from 'axios';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost/ngo/backend/api').replace(/\/$/, '');

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
});

/** Error thrown by every service call: message + field errors from the API. */
export class ApiError extends Error {
  constructor(message, status = 0, errors = null) {
    super(message);
    this.status = status;
    this.errors = errors || {};
  }
}

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response) {
      const body = err.response.data || {};
      return Promise.reject(new ApiError(body.message || 'Something went wrong. Please try again.', err.response.status, body.errors));
    }
    if (err.code === 'ECONNABORTED') return Promise.reject(new ApiError('The server took too long to respond. Please try again.'));
    return Promise.reject(new ApiError('Unable to reach the server. Please check your connection and try again.'));
  },
);

/** Unwrap the standard { success, message, data, meta } envelope. */
export const unwrap = (res) => ({ data: res.data.data, meta: res.data.meta || null, message: res.data.message });

export const get = (url, params) => api.get(url, { params }).then(unwrap);
export const post = (url, body) => api.post(url, body).then(unwrap);

export default api;
