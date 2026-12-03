import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, tokenStore } from '../lib/api';
import type { PublicUser } from '../types';

interface AuthValue {
  user: PublicUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<PublicUser>;
  register: (input: {
    name: string;
    email: string;
    phone?: string;
    password: string;
    preferredLanguage?: string;
  }) => Promise<{ user: PublicUser; requiresOtp: boolean; devOtp?: string }>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  updateProfile: (patch: { name?: string; phone?: string | null; preferredLanguage?: string }) => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!tokenStore.get()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api.get<{ user: PublicUser }>('/auth/me');
      setUser(res.user);
    } catch {
      tokenStore.clear();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.post<{ user: PublicUser; token: string }>('/auth/login', { email, password });
    tokenStore.set(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback<AuthValue['register']>(async (input) => {
    const res = await api.post<{
      user: PublicUser;
      token?: string;
      requiresOtp: boolean;
      devOtp?: string;
    }>('/auth/register', input);
    if (res.token) {
      tokenStore.set(res.token);
      setUser(res.user);
    }
    return { user: res.user, requiresOtp: res.requiresOtp, devOtp: res.devOtp };
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      /* signing out locally is enough */
    }
    tokenStore.clear();
    setUser(null);
  }, []);

  const updateProfile = useCallback<AuthValue['updateProfile']>(async (patch) => {
    const res = await api.patch<{ user: PublicUser }>('/auth/me', patch);
    setUser(res.user);
  }, []);

  const value = useMemo<AuthValue>(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'ADMIN',
      login,
      register,
      logout,
      refresh,
      updateProfile,
    }),
    [user, loading, login, register, logout, refresh, updateProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
