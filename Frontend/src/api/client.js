const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

let csrfToken = null;
export const setCsrfToken = (token) => { csrfToken = token || null; };

export class ApiError extends Error {
  constructor(message, status, details = null) {
    super(message);
    this.status = status;
    this.retryAfterSeconds = details?.retryAfterSeconds || 0;
    this.attemptsRemaining = details?.attemptsRemaining;
  }
}

let onUnauthorized = null;
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

/**
 * auth: true  -> 401 memicu logout otomatis
 * auth: false -> endpoint publik / login / session check
 * Semua error backend berbentuk { message } -> dilempar sebagai ApiError.
 */
export async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = {};
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== undefined && !isFormData) headers['Content-Type'] = 'application/json';
  if (auth && !['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase()) && csrfToken) {
    headers['X-CSRF-Token'] = csrfToken;
  }

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? (isFormData ? body : JSON.stringify(body)) : undefined,
      credentials: 'include',
    });
  } catch {
    throw new ApiError('Tidak dapat terhubung ke server', 0);
  }

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    if (res.status === 401 && auth) onUnauthorized?.();
    throw new ApiError(data?.message || 'Terjadi kesalahan', res.status, data);
  }
  return data;
}
