import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { setUnauthorizedHandler } from '../api/client';
import { authService } from '../services/authService';
import { User } from '../types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (token: string, user: User) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    try {
      const current = await authService.me();
      setUser(current);
      await AsyncStorage.setItem('tourplanner_user', JSON.stringify(current));
    } catch {
      await AsyncStorage.multiRemove(['tourplanner_token', 'tourplanner_user']);
      setToken(null);
      setUser(null);
    }
  };

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setToken(null);
      setUser(null);
    });

    (async () => {
      try {
        const storedToken = await AsyncStorage.getItem('tourplanner_token');
        const storedUser = await AsyncStorage.getItem('tourplanner_user');
        if (storedToken) {
          setToken(storedToken);
          if (storedUser) setUser(JSON.parse(storedUser));
          await refreshUser();
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const login = async (newToken: string, newUser: User) => {
    await AsyncStorage.setItem('tourplanner_token', newToken);
    await AsyncStorage.setItem('tourplanner_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  const logout = async () => {
    await AsyncStorage.multiRemove(['tourplanner_token', 'tourplanner_user']);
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
