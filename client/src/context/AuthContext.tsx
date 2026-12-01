import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, TOKEN_STORAGE_KEY } from '../services/api';
import { Employee } from '../types';

interface AuthContextValue {
  employee: Employee | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    jobTitle?: string;
    department?: string;
  }) => Promise<void>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
  setEmployee: React.Dispatch<React.SetStateAction<Employee | null>>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(TOKEN_STORAGE_KEY)
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setEmployee(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!storedToken) {
      setEmployee(null);
      setIsLoading(false);
      return;
    }

    try {
      const res = await api.get<{ success: boolean; data: Employee }>('/auth/me');
      setEmployee(res.data.data);
    } catch {
      logout();
    } finally {
      setIsLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = async (email: string, password: string) => {
    const res = await api.post<{
      success: boolean;
      data: { token: string; employee: Employee };
    }>('/auth/login', { email, password });

    localStorage.setItem(TOKEN_STORAGE_KEY, res.data.data.token);
    setToken(res.data.data.token);
    setEmployee(res.data.data.employee);
  };

  const register = async (payload: {
    name: string;
    email: string;
    password: string;
    jobTitle?: string;
    department?: string;
  }) => {
    const res = await api.post<{
      success: boolean;
      data: { token: string; employee: Employee };
    }>('/auth/register', payload);

    localStorage.setItem(TOKEN_STORAGE_KEY, res.data.data.token);
    setToken(res.data.data.token);
    setEmployee(res.data.data.employee);
  };

  return (
    <AuthContext.Provider
      value={{
        employee,
        token,
        isLoading,
        isAuthenticated: Boolean(employee && token),
        login,
        register,
        logout,
        refreshProfile,
        setEmployee,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
