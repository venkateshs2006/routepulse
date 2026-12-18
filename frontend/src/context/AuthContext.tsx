import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';
import { User } from '../types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('tourplanner_token'));
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem('tourplanner_user');
    return raw ? JSON.parse(raw) : null;
  });
  const [loading, setLoading] = useState<boolean>(!!token);

  const refreshUser = async () => {
    const currentToken = localStorage.getItem('tourplanner_token');
    if (!currentToken) {
      setLoading(false);
      return;
    }
    try {
      const res = await api.get<User>('/auth/me');
      setUser(res.data);
      localStorage.setItem('tourplanner_user', JSON.stringify(res.data));
    } catch {
      localStorage.removeItem('tourplanner_token');
      localStorage.removeItem('tourplanner_user');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      refreshUser();
    } else {
      setLoading(false);
    }
  }, [token]);

  const login = (newToken: string, newUser: User) => {
    localStorage.setItem('tourplanner_token', newToken);
    localStorage.setItem('tourplanner_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  const logout = () => {
    localStorage.removeItem('tourplanner_token');
    localStorage.removeItem('tourplanner_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
