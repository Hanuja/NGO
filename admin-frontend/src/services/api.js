import axios from 'axios';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost/ngo/backend/api').replace(/\/$/, '');
export const TOKEN_KEY = 'cp_admin_token';

/** The token lives in sessionStorage: it is cleared when the browser tab is closed. */
export const getToken = () => sessionStorage.getItem(TOKEN_KEY);
export const setToken = (token) => (token ? sessionStorage.setItem(TOKEN_KEY, token) : sessionStorage.removeItem(TOKEN_KEY));

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: { Accept: 'application/json' },
});

export class ApiError extends Error {
  constructor(message, status = 0, errors = null) {
    super(message);
    this.status = status;
    this.errors = errors || {};
  }
}

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    if (!err.response) {
      return Promise.reject(new ApiError('Unable to reach the API. Check that Apache and PostgreSQL are running.'));
    }
    let body = err.response.data || {};
    if (body instanceof Blob) {
      try {
        body = JSON.parse(await body.text());
      } catch {
        body = {};
      }
    }
    const isLogin = err.config?.url?.includes('/auth/login');
    if (err.response.status === 401 && !isLogin && getToken()) {
      setToken(null);
      window.dispatchEvent(new Event('cp:unauthorized'));
    }
    return Promise.reject(new ApiError(body.message || 'Something went wrong.', err.response.status, body.errors));
  },
);

const unwrap = (res) => ({ data: res.data.data, meta: res.data.meta || null, message: res.data.message });

export const get = (url, params) => api.get(url, { params }).then(unwrap);
export const post = (url, body, config) => api.post(url, body, config).then(unwrap);
export const put = (url, body, params) => api.put(url, body, { params }).then(unwrap);
export const del = (url, params) => api.delete(url, { params }).then(unwrap);

/** Download an authenticated file (CSV / PDF) and save it in the browser. */
export async function download(url, params, fallbackName) {
  const res = await api.get(url, { params, responseType: 'blob' });
  const header = res.headers['content-disposition'] || '';
  const name = /filename="?([^";]+)"?/.exec(header)?.[1] || fallbackName;
  const href = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

export default api;
