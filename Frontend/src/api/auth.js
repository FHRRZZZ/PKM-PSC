import { request } from './client';

// -> { token, user: { id, username, email, role } }
export const login = (email, password) =>
  request('/api/auth/login', { method: 'POST', body: { email, password }, auth: false });

export const requestPasswordRecovery = (payload) =>
  request('/api/auth/forgot-password', { method: 'POST', body: payload, auth: false });

// -> { id, username, email, role }
export const getMe = () => request('/api/auth/me');