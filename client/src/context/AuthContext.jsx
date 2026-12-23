import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { TOKEN_KEY, USER_KEY } from '../api/axios';
import { loginRequest, meRequest, registerRequest } from '../api/authApi';

export const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Holds authentication state: current user, token and the loading flag.
 * The token is stored in localStorage for this assessment. That is simple,
 * but any XSS bug could read it, so production apps should prefer HttpOnly cookies.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [initializing, setInitializing] = useState(true);

  // Restore the session on page load by asking the server who the token belongs to.
  useEffect(() => {
    let cancelled = false;

    async function restore() {
      const storedToken = localStorage.getItem(TOKEN_KEY);
      if (!storedToken) {
        setInitializing(false);
        return;
      }
      try {
        const freshUser = await meRequest();
        if (cancelled) return;
        setUser(freshUser);
        localStorage.setItem(USER_KEY, JSON.stringify(freshUser));
      } catch {
        if (cancelled) return;
        // Token was invalid or expired. The Axios interceptor already cleared storage.
        setUser(null);
        setToken(null);
      } finally {
        if (!cancelled) setInitializing(false);
      }
    }

    restore();
    return () => {
      cancelled = true;
    };
  }, []);

  // The Axios interceptor fires this event when a request returns 401.
  useEffect(() => {
    function handleUnauthorized() {
      setUser(null);
      setToken(null);
    }
    window.addEventListener('incidentdesk:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('incidentdesk:unauthorized', handleUnauthorized);
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await loginRequest(email, password);
    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => registerRequest(payload), []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, token, initializing, isAuthenticated: Boolean(user && token), login, register, logout }),
    [user, token, initializing, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
