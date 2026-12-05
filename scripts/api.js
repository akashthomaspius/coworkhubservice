/**
 * CoWork Hub — React API Client
 * Copy this file to: src/api.js
 *
 * Usage:
 *   import api from './api';
 *   const { user } = await api.auth.login(email, password);
 *   const { data } = await api.clients.getAll({ center: id, search: 'john' });
 *
 * Token storage: in-memory only (never localStorage).
 * Tokens auto-refresh before they expire.
 * Listen for session expiry: window.addEventListener('auth:logout', cb)
 */

const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// ─── Token store (in-memory) ──────────────────────────────────────────────────
const tokenStore = (() => {
  let _token = null;
  let _expiresAt = 0;
  let _refreshTimer = null;

  const clear = () => {
    _token = null;
    _expiresAt = 0;
    if (_refreshTimer) clearTimeout(_refreshTimer);
    _refreshTimer = null;
  };

  const set = (token, expiresIn) => {
    _token = token;
    _expiresAt = Date.now() + expiresIn;
    if (_refreshTimer) clearTimeout(_refreshTimer);
    // Refresh 60s before expiry
    const delay = Math.max(0, expiresIn - 60000);
    _refreshTimer = setTimeout(() => silentRefresh(), delay);
  };

  const get = () => _token;
  const isExpired = () => Date.now() >= _expiresAt;

  return { set, get, clear, isExpired };
})();

// ─── Request queue for concurrent calls during refresh ───────────────────────
let isRefreshing = false;
let refreshQueue = [];

const processQueue = (error, token = null) => {
  refreshQueue.forEach(({ resolve, reject }) => error ? reject(error) : resolve(token));
  refreshQueue = [];
};

// ─── Silent token refresh ─────────────────────────────────────────────────────
const silentRefresh = async () => {
  if (isRefreshing) {
    return new Promise((resolve, reject) => refreshQueue.push({ resolve, reject }));
  }
  isRefreshing = true;
  try {
    const res = await fetch(`${BASE_URL}/auth/refresh`, { method: 'POST', credentials: 'include' });
    if (!res.ok) throw new Error('Refresh failed');
    const { accessToken, expiresIn } = await res.json();
    tokenStore.set(accessToken, expiresIn);
    processQueue(null, accessToken);
    return accessToken;
  } catch (err) {
    tokenStore.clear();
    processQueue(err);
    window.dispatchEvent(new Event('auth:logout'));
    throw err;
  } finally {
    isRefreshing = false;
  }
};

// ─── Core fetch wrapper ───────────────────────────────────────────────────────
const request = async (method, path, body, options = {}) => {
  let token = tokenStore.get();

  // Auto-refresh if expired
  if (token && tokenStore.isExpired()) {
    token = await silentRefresh();
  }

  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    credentials: 'include',
    body: body ? JSON.stringify(body) : undefined,
    ...options
  });

  // Retry once on 401 with a fresh token
  if (res.status === 401 && !options._retry) {
    try {
      const newToken = await silentRefresh();
      return request(method, path, body, { ...options, _retry: true });
    } catch {
      throw new Error('Session expired');
    }
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.message || 'Request failed'), { status: res.status, data });
  return data;
};

const get  = (path, params) => request('GET', path + (params ? '?' + new URLSearchParams(params) : ''));
const post = (path, body)   => request('POST', path, body);
const put  = (path, body)   => request('PUT', path, body);
const patch = (path, body)  => request('PATCH', path, body);
const del  = (path)         => request('DELETE', path);

// ─── Auth ─────────────────────────────────────────────────────────────────────
const auth = {
  register: async (name, email, password, role, centers) => {
    const res = await post('/auth/register', { name, email, password, role, centers });
    tokenStore.set(res.accessToken, res.expiresIn);
    return res;
  },
  login: async (email, password) => {
    const res = await post('/auth/login', { email, password });
    tokenStore.set(res.accessToken, res.expiresIn);
    return res;
  },
  logout: async () => {
    try { await post('/auth/logout'); } finally { tokenStore.clear(); }
  },
  logoutAll: async () => {
    try { await post('/auth/logout-all'); } finally { tokenStore.clear(); }
  },
  me:             ()              => get('/auth/me'),
  changePassword: (current, next) => patch('/auth/change-password', { currentPassword: current, newPassword: next }),
  getUsers:       ()              => get('/auth/users'),
  createUser:     (data)          => post('/auth/users', data),
  updateUser:     (id, data)      => patch(`/auth/users/${id}`, data),
  deleteUser:     (id)            => del(`/auth/users/${id}`)
};

// ─── Centers ──────────────────────────────────────────────────────────────────
const centers = {
  getAll:   (params) => get('/centers', params),
  getById:  (id)     => get(`/centers/${id}`),
  create:   (data)   => post('/centers', data),
  update:   (id, d)  => put(`/centers/${id}`, d),
  remove:   (id)     => del(`/centers/${id}`)
};

// ─── Clients ──────────────────────────────────────────────────────────────────
const clients = {
  getAll:  (params) => get('/clients', params),
  getById: (id)     => get(`/clients/${id}`),
  create:  (data)   => post('/clients', data),
  update:  (id, d)  => put(`/clients/${id}`, d),
  remove:  (id)     => del(`/clients/${id}`)
};

// ─── Seats ────────────────────────────────────────────────────────────────────
const seats = {
  getAll:  (params)          => get('/seats', params),
  getById: (id)              => get(`/seats/${id}`),
  create:  (data)            => post('/seats', data),
  update:  (id, d)           => put(`/seats/${id}`, d),
  assign:  (id, clientName, clientId) => patch(`/seats/${id}/assign`, { clientName, clientId }),
  release: (id)              => patch(`/seats/${id}/release`),
  ready:   (id)              => patch(`/seats/${id}/ready`),
  remove:  (id)              => del(`/seats/${id}`)
};

// ─── Bookings ─────────────────────────────────────────────────────────────────
const bookings = {
  getAll:  (params) => get('/bookings', params),
  getById: (id)     => get(`/bookings/${id}`),
  create:  (data)   => post('/bookings', data),
  update:  (id, d)  => put(`/bookings/${id}`, d),
  confirm: (id)     => patch(`/bookings/${id}/confirm`),
  reject:  (id)     => patch(`/bookings/${id}/reject`),
  cancel:  (id)     => patch(`/bookings/${id}/cancel`),
  remove:  (id)     => del(`/bookings/${id}`)
};

// ─── Expenses ─────────────────────────────────────────────────────────────────
const expenses = {
  getAll:  (params) => get('/expenses', params),
  getById: (id)     => get(`/expenses/${id}`),
  create:  (data)   => post('/expenses', data),
  update:  (id, d)  => put(`/expenses/${id}`, d),
  remove:  (id)     => del(`/expenses/${id}`)
};

// ─── Notifications ────────────────────────────────────────────────────────────
const notifications = {
  getAll:   (params) => get('/notifications', params),
  create:   (data)   => post('/notifications', data),
  markRead: (id)     => patch(`/notifications/${id}/read`),
  readAll:  (center) => patch('/notifications/read-all', { center })
};

// ─── Dashboard ────────────────────────────────────────────────────────────────
const dashboard = {
  stats:            (center) => get('/dashboard/stats', center ? { center } : undefined),
  revenueTrend:     (center) => get('/dashboard/revenue-trend', center ? { center } : undefined),
  expenseBreakdown: (center) => get('/dashboard/expense-breakdown', center ? { center } : undefined)
};

// ─── Export ───────────────────────────────────────────────────────────────────
const api = { auth, centers, clients, seats, bookings, expenses, notifications, dashboard };
export default api;
