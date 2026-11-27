import React, { createContext, useEffect, useState, useCallback } from 'react';
import type { User } from '@/types';
import { storageService } from '@/services/storageService';
import { authMockService } from '@/services/mock/authMockService';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Initialize Auth state from storageService
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const storedToken = storageService.getToken();
        const storedUser = storageService.getUser();

        if (storedToken && storedUser) {
          setUser(storedUser);
        } else if (storedToken) {
          const freshUser = await authMockService.fetchCurrentUser(storedToken);
          setUser(freshUser);
          storageService.setUser(freshUser);
        }
      } catch (error) {
        console.warn('Session restoration failed:', error);
        storageService.clearAuth();
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const { user: authedUser, token } = await authMockService.login(email, password);
      storageService.setToken(token);
      storageService.setUser(authedUser);
      setUser(authedUser);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    setIsLoading(true);
    try {
      const { user: newUser, token } = await authMockService.register(name, email, password);
      storageService.setToken(token);
      storageService.setUser(newUser);
      setUser(newUser);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    storageService.clearAuth();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
