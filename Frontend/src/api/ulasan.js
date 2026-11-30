import { request } from './client';

export const getUlasan = () => request('/api/ulasan', { auth: false });
export const getUlasanAdmin = () => request('/api/ulasan/admin');
export const createUlasan = (body) => request('/api/ulasan', { method: 'POST', body });
export const updateUlasan = (id, body) => request(`/api/ulasan/${id}`, { method: 'PUT', body });
export const deleteUlasan = (id) => request(`/api/ulasan/${id}`, { method: 'DELETE' });
