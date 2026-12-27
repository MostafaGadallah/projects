import type { User } from '@/types';
import { CURRENT_USER_MOCK } from '@/constants/mockData';
import { createId } from '@/lib/ids';

export interface AuthResponse {
  user: User;
  token: string;
}

/**
 * Mock authentication service contract.
 * Easily replaceable with real Axios API calls in future milestones.
 */
export const authMockService = {
  async login(email: string, password: string): Promise<AuthResponse> {
    // Simulate network latency
    await new Promise((resolve) => setTimeout(resolve, 600));

    if (!email || !password) {
      throw new Error('Email and password are required');
    }

    const mockToken = `mock_jwt_token_${Date.now()}`;
    const user: User = {
      ...CURRENT_USER_MOCK,
      email,
    };

    return { user, token: mockToken };
  },

  async register(name: string, email: string, password: string): Promise<AuthResponse> {
    await new Promise((resolve) => setTimeout(resolve, 600));

    if (!name || !email || !password) {
      throw new Error('All registration fields are required');
    }

    const mockToken = `mock_jwt_token_${Date.now()}`;
    const user: User = {
      id: createId('usr'),
      name,
      email,
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      role: 'admin',
      createdAt: new Date().toISOString(),
    };

    return { user, token: mockToken };
  },

  async fetchCurrentUser(token: string): Promise<User> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    if (!token) {
      throw new Error('Invalid authentication token');
    }
    return CURRENT_USER_MOCK;
  },
};
