import api from './axios';

/** Admin only: engineer accounts for the assignment dropdown. */
export async function listEngineers() {
  const { data } = await api.get('/users');
  return data.data.users;
}
