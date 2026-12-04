import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';
import { getToken, setToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(!!getToken());
  const [bootError, setBootError] = useState(null);

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setAdmin(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setBootError(null);
    try {
      const res = await authService.profile();
      setAdmin(res.data);
    } catch (error) {
      if (error.status !== 401) setBootError(error);
      setAdmin(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const onUnauthorized = () => setAdmin(null);
    window.addEventListener('cp:unauthorized', onUnauthorized);
    return () => window.removeEventListener('cp:unauthorized', onUnauthorized);
  }, []);

  const login = async (email, password) => {
    const res = await authService.login(email, password);
    setToken(res.data.token);
    setAdmin({ ...res.data.admin, permissions: res.data.permissions });
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch {
      /* the local session is cleared regardless */
    }
    setToken(null);
    setAdmin(null);
  };

  /** UI hint only: every permission is enforced again by the PHP API. */
  const can = (permission) => !!admin?.permissions?.includes(permission);

  return <AuthContext.Provider value={{ admin, setAdmin, loading, bootError, refresh, login, logout, can }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
