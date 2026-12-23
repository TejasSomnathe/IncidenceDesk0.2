import api from './axios';

export async function registerRequest(payload) {
  // Only these three fields are sent. There is no role field on purpose.
  const { data } = await api.post('/auth/register', {
    name: payload.name,
    email: payload.email,
    password: payload.password,
  });
  return data.data.user;
}

export async function loginRequest(email, password) {
  const { data } = await api.post('/auth/login', { email, password });
  return data.data; // { user, token }
}

export async function meRequest() {
  const { data } = await api.get('/auth/me');
  return data.data.user;
}
