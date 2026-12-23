import api from './axios';

export async function listIncidents(params = {}) {
  // Remove empty params so the backend only receives active filters.
  const clean = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== undefined && value !== null)
  );
  const { data } = await api.get('/incidents', { params: clean });
  return data.data; // { items, pagination }
}

export async function getIncident(id) {
  const { data } = await api.get(`/incidents/${id}`);
  return data.data.incident;
}

export async function createIncident(payload) {
  const { data } = await api.post('/incidents', payload);
  return data.data.incident;
}

export async function assignIncident(id, assigneeId) {
  const { data } = await api.patch(`/incidents/${id}/assign`, { assigneeId });
  return data.data.incident;
}

export async function changeIncidentSeverity(id, severity) {
  const { data } = await api.patch(`/incidents/${id}/severity`, { severity });
  return data.data.incident;
}

export async function changeIncidentStatus(id, status, note) {
  const { data } = await api.patch(`/incidents/${id}/status`, { status, note });
  return data.data.incident;
}

export async function addIncidentNote(id, note) {
  const { data } = await api.post(`/incidents/${id}/notes`, { note });
  return data.data.incident;
}
