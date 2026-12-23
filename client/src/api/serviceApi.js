import api from './axios';

export async function listServices({ includeInactive = false } = {}) {
  const { data } = await api.get('/services', {
    params: includeInactive ? { includeInactive: 'true' } : {},
  });
  return data.data.services;
}

export async function createService(payload) {
  const { data } = await api.post('/services', payload);
  return data.data.service;
}

export async function updateService(id, payload) {
  const { data } = await api.patch(`/services/${id}`, payload);
  return data.data.service;
}
