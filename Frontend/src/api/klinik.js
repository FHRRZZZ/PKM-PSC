import { request as apiRequest } from './client';

const request = (path, options) => apiRequest(`/api/klinik${path}`, options);

// Jika ada file -> multipart (field `foto`), jika tidak -> JSON.
// Catatan: null/undefined tidak dikirim lewat multipart.
export function buildBody(data, file) {
  if (!file) return data;
  const fd = new FormData();
  Object.entries(data).forEach(([k, v]) => {
    if (v !== null && v !== undefined) fd.append(k, String(v));
  });
  fd.append('foto', file);
  return fd;
}

const crud = (resource) => ({
  list: () => request(`/${resource}`),
  create: (body) => request(`/${resource}`, { method: 'POST', body }),
  update: (id, body) => request(`/${resource}/${id}`, { method: 'PUT', body }),
  remove: (id) => request(`/${resource}/${id}`, { method: 'DELETE' }),
});

// Profil (data tunggal)
export const getProfil = () => request('/profil');
export const updateProfil = (body) => request('/profil', { method: 'PUT', body });

export const jamApi = crud('jam-operasional');
export const dokterApi = crud('dokter');
export const jadwalApi = crud('jadwal-praktik');
export const strukturApi = crud('struktur-organisasi');
export const alurApi = {
  ...crud('alur-berobat'),
  listCategories: () => request('/alur-berobat/kategori'),
  createCategory: (body) => request('/alur-berobat/kategori', { method: 'POST', body }),
  updateCategory: (id, body) => request(`/alur-berobat/kategori/${id}`, { method: 'PUT', body }),
  removeCategory: (id) => request(`/alur-berobat/kategori/${id}`, { method: 'DELETE' }),
};
