import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authApi, LoginPayload, RegisterPayload } from '../api/auth';
import { setUnauthorizedHandler } from '../api/client';
import { isNetworkError, isUnauthorized } from '../lib/apiError';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: 'CUSTOMER' | 'DRIVER' | 'ADMIN';
  status: 'ACTIVE' | 'INACTIVE';
  driverProfile?: any;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  role: 'CUSTOMER' | 'DRIVER' | 'ADMIN' | null;
  isLoading: boolean;
  isOffline: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  retrySession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  token: null,
  role: null,
  isLoading: true,
  isOffline: false,
  login: async () => {},
  register: async () => {},
  logout: async () => {},
  refreshUser: async () => {},
  retrySession: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const mounted = useRef(true);

  const clearSession = useCallback(async () => {
    await AsyncStorage.removeItem('auth_token');
    await AsyncStorage.removeItem('user_data');
    setToken(null);
    setUser(null);
    setIsOffline(false);
  }, []);

  /**
   * A stored session survives a failed refresh. The token is only dropped when
   * the server actually rejects it (401), never because the network is down.
   */
  const restoreSession = useCallback(async () => {
    try {
      setIsLoading(true);
      const storedToken = await AsyncStorage.getItem('auth_token');
      const storedUser = await AsyncStorage.getItem('user_data');

      if (!storedToken) {
        setToken(null);
        setUser(null);
        setIsOffline(false);
        return;
      }

      setToken(storedToken);
      if (storedUser) {
        try {
          setUser(JSON.parse(storedUser));
        } catch {
          await AsyncStorage.removeItem('user_data');
        }
      }

      const response = await authApi.getMe();
      if (response.success && response.data) {
        setUser(response.data);
        setIsOffline(false);
        await AsyncStorage.setItem('user_data', JSON.stringify(response.data));
      }
    } catch (error) {
      if (isUnauthorized(error)) {
        await clearSession();
      } else if (isNetworkError(error)) {
        // Keep the session and say so; the user can retry when they are back.
        setIsOffline(true);
      } else {
        setIsOffline(true);
      }
    } finally {
      if (mounted.current) setIsLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    mounted.current = true;
    setUnauthorizedHandler(() => {
      setToken(null);
      setUser(null);
      setIsOffline(false);
    });
    restoreSession();
    return () => {
      mounted.current = false;
      setUnauthorizedHandler(null);
    };
  }, [restoreSession]);

  const login = async (payload: LoginPayload) => {
    const response = await authApi.login(payload);
    if (response.success && response.data) {
      const { token: newToken, user: userData } = response.data;
      setToken(newToken);
      setUser(userData);
      setIsOffline(false);
      await AsyncStorage.setItem('auth_token', newToken);
      await AsyncStorage.setItem('user_data', JSON.stringify(userData));
    } else {
      throw new Error(response.message || 'Login failed');
    }
  };

  const register = async (payload: RegisterPayload) => {
    const response = await authApi.register(payload);
    if (response.success && response.data) {
      const { token: newToken, user: userData } = response.data;
      setToken(newToken);
      setUser(userData);
      setIsOffline(false);
      await AsyncStorage.setItem('auth_token', newToken);
      await AsyncStorage.setItem('user_data', JSON.stringify(userData));
    } else {
      throw new Error(response.message || 'Registration failed');
    }
  };

  const logout = async () => {
    await authApi.logout();
    await clearSession();
  };

  const refreshUser = async () => {
    try {
      const response = await authApi.getMe();
      if (response.success && response.data) {
        setUser(response.data);
        setIsOffline(false);
        await AsyncStorage.setItem('user_data', JSON.stringify(response.data));
      }
    } catch (error) {
      if (isUnauthorized(error)) {
        await clearSession();
      } else if (isNetworkError(error)) {
        setIsOffline(true);
      }
      console.error('Error refreshing user profile:', error);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        role: user?.role || null,
        isLoading,
        isOffline,
        login,
        register,
        logout,
        refreshUser,
        retrySession: restoreSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
