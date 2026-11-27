import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { authService } from '../services/auth.service';
import { tokenStorage } from '../storage/tokenStorage';
import { connectSocket, disconnectSocket } from '../services/socket';
import { User } from '../types';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Restore stored session on startup
  const bootstrapSession = useCallback(async () => {
    try {
      setIsLoading(true);
      const storedToken = await tokenStorage.getToken();
      if (!storedToken) {
        setUser(null);
        setToken(null);
        disconnectSocket();
        return;
      }

      const currentUser = await authService.getCurrentUser();
      setUser(currentUser);
      setToken(storedToken);

      // Connect Socket.IO automatically with restored token
      connectSocket(storedToken);
    } catch (error) {
      console.warn('[AuthContext] Stored token invalid or expired. Resetting session.');
      await tokenStorage.removeToken();
      setUser(null);
      setToken(null);
      disconnectSocket();
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    bootstrapSession();
  }, [bootstrapSession]);

  const login = async (email: string, password: string) => {
    const data = await authService.login(email, password);
    await tokenStorage.setToken(data.token);
    setToken(data.token);
    setUser(data.user);
    // Connect Socket.IO on login
    connectSocket(data.token);
  };

  const register = async (name: string, email: string, password: string) => {
    const data = await authService.register(name, email, password);
    await tokenStorage.setToken(data.token);
    setToken(data.token);
    setUser(data.user);
    // Connect Socket.IO on registration
    connectSocket(data.token);
  };

  const logout = async () => {
    disconnectSocket();
    await authService.logout();
    await tokenStorage.removeToken();
    setToken(null);
    setUser(null);
  };

  const refreshUser = async () => {
    try {
      const currentUser = await authService.getCurrentUser();
      setUser(currentUser);
    } catch (error) {
      console.error('[AuthContext] Failed to refresh user:', error);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
