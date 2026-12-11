import { request } from './client';

export const getUlasan = () => request('/api/ulasan', { auth: false });
export const apresiasiUlasan = (id) => request(`/api/ulasan/${id}/apresiasi`, { method: 'POST', auth: false });
export const kirimUlasanPublik = (body) => request('/api/ulasan/publik', { method: 'POST', body, auth: false });
export const getUlasanAdmin = () => request('/api/ulasan/admin');

export const updateUlasan = (id, body) => request(`/api/ulasan/${id}`, { method: 'PUT', body });
export const deleteUlasan = (id) => request(`/api/ulasan/${id}`, { method: 'DELETE' });
