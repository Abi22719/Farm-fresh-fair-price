import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);

export function getDashboardPath(role) {
  if (role === 'admin') return '/dashboard/admin';
  if (role === 'farmer') return '/dashboard/farmer';
  return '/dashboard/customer';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authConfig, setAuthConfig] = useState({
    otpEnabled: false,
    emailGatewayConfigured: false,
    passwordMinLength: 8,
    allowedCategories: ['Vegetables', 'Fruits', 'Grains', 'Pulses', 'Dairy'],
  });

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('ffp_token');
    if (!token) {
      setUser(null);
      setAuthLoading(false);
      return null;
    }
    try {
      const res = await api.getCurrentUser();
      setUser(res.user);
      return res.user;
    } catch {
      localStorage.removeItem('ffp_token');
      setUser(null);
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    api
      .getAuthConfig()
      .then((cfg) => setAuthConfig(cfg))
      .catch(() => {});

    refreshUser();
  }, [refreshUser]);

  const login = async (portal, credentials) => {
    const res = await api.loginAccount(portal, credentials);
    localStorage.setItem('ffp_token', res.token);
    setUser(res.user);
    return res;
  };

  const register = async (role, payload) => {
    const res = await api.registerAccount(role, payload);
    localStorage.setItem('ffp_token', res.token);
    setUser(res.user);
    return res;
  };

  const logout = async () => {
    try {
      await api.logoutAccount();
    } catch {
      // Clear local session regardless of network state
    } finally {
      localStorage.removeItem('ffp_token');
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        authConfig,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
