import { request } from './client';

// -> { csrfToken, user: { id, username, email, role } }
export const login = (email, password) =>
  request('/api/auth/login', { method: 'POST', body: { email, password }, auth: false });

export const logout = () =>
  request('/api/auth/logout', { method: 'POST', auth: false });

export const requestPasswordRecovery = (payload) =>
  request('/api/auth/forgot-password', { method: 'POST', body: payload, auth: false });

// -> { csrfToken, user: { id, username, email, role } }
export const getMe = () => request('/api/auth/me', { auth: false });