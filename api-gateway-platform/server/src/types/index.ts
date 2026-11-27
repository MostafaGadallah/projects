import { Request } from 'express';

export type UserRole = 'DEVELOPER' | 'ADMIN';
export type UserStatus = 'ACTIVE' | 'SUSPENDED';
export type ProjectStatus = 'ACTIVE' | 'DISABLED';
export type ApiKeyStatus = 'ACTIVE' | 'REVOKED' | 'EXPIRED';

export interface JwtPayload {
  userId: string;
  email: string;
  role: UserRole;
}

export interface AuthenticatedRequest extends Request {
  user?: JwtPayload;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetTimeMs: number;
}

export interface RateLimitStore {
  increment(key: string, windowMs: number): Promise<{ total: number; resetTimeMs: number }>;
  reset(key: string): Promise<void>;
}

export interface GatewayAuthResult {
  valid: boolean;
  errorCode?: string;
  errorMessage?: string;
  statusCode?: number;
  project?: any;
  apiKey?: any;
}
