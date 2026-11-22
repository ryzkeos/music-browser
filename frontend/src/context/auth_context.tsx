import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, set_unauthorized_handler } from '../lib/api';

interface AuthState {
  is_admin: boolean;
  is_ready: boolean;
  login: (password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [is_admin, set_is_admin] = useState(false);
  const [is_ready, set_is_ready] = useState(false);

  useEffect(() => {
    let is_current = true;
    api
      .get_session()
      .then((session) => {
        if (is_current) set_is_admin(session.is_admin);
      })
      .catch(() => {
        if (is_current) set_is_admin(false);
      })
      .finally(() => {
        if (is_current) set_is_ready(true);
      });
    set_unauthorized_handler(() => set_is_admin(false));
    return () => {
      is_current = false;
      set_unauthorized_handler(null);
    };
  }, []);

  const login = useCallback(async (password: string) => {
    const session = await api.login(password);
    set_is_admin(session.is_admin);
  }, []);

  const logout = useCallback(async () => {
    await api.logout();
    set_is_admin(false);
  }, []);

  const value = useMemo(() => ({ is_admin, is_ready, login, logout }), [is_admin, is_ready, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function use_auth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error('use_auth must be used inside AuthProvider');
  return context;
}
