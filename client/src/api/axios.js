import axios from 'axios';

export const TOKEN_KEY = 'incidentdesk_token';
export const USER_KEY = 'incidentdesk_user';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' },
});

// Attach the stored JWT to every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Central handling for expired or invalid sessions.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    // Only clear the session on 401 for authenticated calls, not for a failed login attempt.
    if (status === 401 && !url.includes('/auth/login') && !url.includes('/auth/register')) {
      const hadSession = Boolean(localStorage.getItem(TOKEN_KEY));
      if (hadSession) {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        window.dispatchEvent(new CustomEvent('incidentdesk:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

/** Extract a readable message from an Axios error. */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.error?.message) {
    return error.response.data.error.message;
  }
  if (error?.code === 'ERR_NETWORK') {
    return 'Cannot reach the server. Check that the backend is running.';
  }
  return fallback;
}

export default api;
