import { request } from './client';

export const getHomepageIntros = () =>
  request('/api/homepage-intro', { auth: false });

export const getHomepageIntrosAdmin = () =>
  request('/api/homepage-intro/admin');

export const createHomepageIntro = (payload) =>
  request('/api/homepage-intro', { method: 'POST', body: payload });

export const updateHomepageIntro = (id, payload) =>
  request(`/api/homepage-intro/${id}`, { method: 'PUT', body: payload });

export const deleteHomepageIntro = (id) =>
  request(`/api/homepage-intro/${id}`, { method: 'DELETE' });
