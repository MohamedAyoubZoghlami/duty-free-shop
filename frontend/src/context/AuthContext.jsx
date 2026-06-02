import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '@/services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem('accessToken') || localStorage.getItem('token');
    if (!token) { setLoading(false); return; }
    try {
      const { data } = await authApi.me();
      setUser(data.user || data);
    } catch {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadUser(); }, [loadUser]);

  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener('auth-logout', onLogout);
    return () => window.removeEventListener('auth-logout', onLogout);
  }, []);

  const login = async (email, password) => {
    const { data } = await authApi.login({ email, password });
    localStorage.setItem('accessToken', data.accessToken);
    localStorage.setItem('token', data.accessToken); // backward compat
    if (data.refreshToken) localStorage.setItem('refreshToken', data.refreshToken);
    setUser(data.user);
    return data;
  };

  // Step 1: create account → server sends a verification code.
  // No session is established here; the caller must collect the code and call verifyCode.
  const register = async (payload) => {
    const { data } = await authApi.register(payload);
    return data; // { success, message, email }
  };

  // Step 2: verify the 6-digit code → server returns access+refresh tokens, log the user in.
  const verifyCode = async ({ email, code }) => {
    const { data } = await authApi.verifyCode({ email, code });
    localStorage.setItem('accessToken', data.accessToken);
    localStorage.setItem('token', data.accessToken);
    if (data.refreshToken) localStorage.setItem('refreshToken', data.refreshToken);
    setUser(data.user);
    return data;
  };

  const resendVerification = (email) => authApi.resendVerification(email);

  const logout = async () => {
    try { await authApi.logout(); } catch {}
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  const updateUser = (updates) => setUser((prev) => {
    const updated = { ...prev, ...updates };
    localStorage.setItem('user', JSON.stringify(updated));
    return updated;
  });

  const isAdmin = user?.role === 'admin';
  const isStaff = user?.role === 'staff';
  const isTraveler = user?.role === 'traveler';
  const isAuthenticated = !!user;

  return (
    <AuthContext.Provider value={{ user, loading, login, register, verifyCode, resendVerification, logout, loadUser, updateUser, isAdmin, isStaff, isTraveler, isAuthenticated }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
