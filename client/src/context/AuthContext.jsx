import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { storageService } from '../services/storageService';

const AuthContext = createContext(null);

export const getHomeRouteForRole = (role) => {
  if (role === 'admin') return '/admin';
  if (role === 'teacher') return '/teacher';
  if (role === 'student') return '/student';
  return '/login';
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => storageService.getSessionUser());
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    const token = storageService.getToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      storageService.setSession(token, data.user);
    } catch {
      storageService.clearSession();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    storageService.setSession(data.token, data.user);
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      if (storageService.getToken()) {
        await api.post('/auth/logout');
      }
    } catch {
      // Ignore logout network error when clearing local state
    } finally {
      storageService.clearSession();
      setUser(null);
    }
  };

  const resetDemoData = async () => {
    await api.post('/auth/reset-demo');
    await refreshMe();
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshMe, resetDemoData }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
