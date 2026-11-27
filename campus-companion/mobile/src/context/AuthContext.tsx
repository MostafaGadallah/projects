import React, { createContext, useState, useEffect, ReactNode } from 'react';
import { User } from '@/types/models';
import { getItem, setItem, removeItem } from '@/storage/storage';
import { STORAGE_KEYS } from '@/constants/storageKeys';
import { authApi } from '@/services/api';
import { LoginFormData, RegisterFormData } from '@/utils/validation';

export interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  setAuthData: (user: User, token: string) => Promise<void>;
  login: (credentials: LoginFormData) => Promise<void>;
  register: (data: RegisterFormData) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  isLoading: true,
  isAuthenticated: false,
  setAuthData: async () => {},
  login: async () => {},
  register: async () => {},
  logout: async () => {},
});

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    async function loadStoredAuth() {
      try {
        const storedToken = await getItem<string>(STORAGE_KEYS.AUTH_TOKEN);
        if (!storedToken) {
          setIsLoading(false);
          return;
        }

        // Validate session with real backend GET /api/auth/me
        setToken(storedToken);
        const meResponse = await authApi.getMe();
        if (meResponse?.data?.user) {
          setUser(meResponse.data.user);
          await setItem(STORAGE_KEYS.USER_DATA, meResponse.data.user);
        } else {
          // Fallback to local stored user if backend is offline/mock
          const storedUser = await getItem<User>(STORAGE_KEYS.USER_DATA);
          if (storedUser) {
            setUser(storedUser);
          } else {
            await logout();
          }
        }
      } catch (error) {
        // If network error, attempt to keep stored user so app works offline
        const storedUser = await getItem<User>(STORAGE_KEYS.USER_DATA);
        if (storedUser) {
          setUser(storedUser);
        } else {
          await logout();
        }
      } finally {
        setIsLoading(false);
      }
    }

    loadStoredAuth();
  }, []);

  const setAuthData = async (newUser: User, newToken: string) => {
    setUser(newUser);
    setToken(newToken);
    await setItem(STORAGE_KEYS.USER_DATA, newUser);
    await setItem(STORAGE_KEYS.AUTH_TOKEN, newToken);
  };

  const login = async (credentials: LoginFormData) => {
    const res = await authApi.login(credentials);
    const { token: newToken, user: newUser } = res.data;
    await setAuthData(newUser, newToken);
  };

  const register = async (data: RegisterFormData) => {
    const res = await authApi.register({
      name: data.name,
      email: data.email,
      password: data.password,
      university: data.university,
      major: data.major,
    });
    const { token: newToken, user: newUser } = res.data;
    await setAuthData(newUser, newToken);
  };

  const logout = async () => {
    setUser(null);
    setToken(null);
    await removeItem(STORAGE_KEYS.USER_DATA);
    await removeItem(STORAGE_KEYS.AUTH_TOKEN);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: !!token && !!user,
        setAuthData,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
