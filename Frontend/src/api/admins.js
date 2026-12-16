import { request } from './client';

// Semua endpoint ini KHUSUS superadmin dan hanya mengelola akun dengan role 'admin'.
// Item: { id, username, email, role: 'admin', createdAt, updatedAt }
export const getAdmins = () => request('/api/admins');

// payload: { username, email, password (min 12 karakter) }
export const createAdmin = (payload) => request('/api/admins', { method: 'POST', body: payload });

// payload parsial; kirim hanya field yang diubah. password opsional (min 12 karakter).
export const updateAdmin = (id, payload) =>
  request(`/api/admins/${id}`, { method: 'PUT', body: payload });

// Akun superadmin tidak bisa diubah atau dihapus lewat endpoint ini.
export const deleteAdmin = (id) => request(`/api/admins/${id}`, { method: 'DELETE' });