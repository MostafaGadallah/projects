import { STORAGE_KEYS } from '@/constants';
import type { User } from '@/types';

/**
 * Safe abstraction over browser storage for authentication tokens and user state.
 */
export const storageService = {
  getToken(): string | null {
    try {
      return localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    } catch {
      return null;
    }
  },

  setToken(token: string): void {
    try {
      localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token);
    } catch (error) {
      console.error('Failed to save auth token to localStorage:', error);
    }
  },

  removeToken(): void {
    try {
      localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
    } catch (error) {
      console.error('Failed to remove auth token from localStorage:', error);
    }
  },

  getUser(): User | null {
    try {
      const data = localStorage.getItem('planpulse_user');
      return data ? (JSON.parse(data) as User) : null;
    } catch {
      return null;
    }
  },

  setUser(user: User): void {
    try {
      localStorage.setItem('planpulse_user', JSON.stringify(user));
    } catch (error) {
      console.error('Failed to save user to localStorage:', error);
    }
  },

  removeUser(): void {
    try {
      localStorage.removeItem('planpulse_user');
    } catch (error) {
      console.error('Failed to remove user from localStorage:', error);
    }
  },

  clearAuth(): void {
    this.removeToken();
    this.removeUser();
  },
};
