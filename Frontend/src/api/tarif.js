import { request } from "./client";

export const getTarifKategori = () =>
  request("/api/tarif/kategori", { auth: false });
export const getTarifItems = (kategoriId) =>
  request(`/api/tarif/item${kategoriId ? `?kategori_id=${kategoriId}` : ""}`, {
    auth: false,
  });
export const createTarifKategori = (body) =>
  request("/api/tarif/kategori", { method: "POST", body });
export const updateTarifKategori = (id, body) =>
  request(`/api/tarif/kategori/${id}`, { method: "PUT", body });
export const deleteTarifKategori = (id) =>
  request(`/api/tarif/kategori/${id}`, { method: "DELETE" });
export const createTarifItem = (body) =>
  request("/api/tarif/item", { method: "POST", body });
export const updateTarifItem = (id, body) =>
  request(`/api/tarif/item/${id}`, { method: "PUT", body });
export const deleteTarifItem = (id) =>
  request(`/api/tarif/item/${id}`, { method: "DELETE" });

// Upload Excel tarif otomatis (multipart)
export async function uploadTarifExcel(file) {
  const fd = new FormData();
  fd.append("file", file);
  return request("/api/tarif/upload-excel", { method: "POST", body: fd });
}
