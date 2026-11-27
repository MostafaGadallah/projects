import type { UserRole } from '../constants/index.js';

/**
 * JWT access token payload.
 */
export interface JwtPayload {
  userId: string;
  email: string;
  role: UserRole;
}

/**
 * Extends Express Request with authenticated user data.
 */
export interface AuthenticatedRequest {
  user: JwtPayload;
}

/**
 * Standard query parameters for list endpoints.
 */
export interface ListQueryParams {
  page?: string;
  limit?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

/**
 * Generic service result for operations that can fail with business errors.
 */
export type ServiceResult<T> =
  | { success: true; data: T }
  | { success: false; error: { code: string; message: string } };
