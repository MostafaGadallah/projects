export type UserRole = 'DEVELOPER' | 'ADMIN';
export type UserStatus = 'ACTIVE' | 'SUSPENDED';
export type ProjectStatus = 'ACTIVE' | 'DISABLED';
export type ApiKeyStatus = 'ACTIVE' | 'REVOKED' | 'EXPIRED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
  _count?: {
    projects: number;
  };
}

export interface RateLimitPolicy {
  id: string;
  projectId: string;
  requestsPerWindow: number;
  windowSeconds: number;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApiProject {
  id: string;
  name: string;
  description?: string;
  ownerId: string;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
  owner?: {
    id: string;
    name: string;
    email: string;
    status: UserStatus;
  };
  rateLimitPolicy?: RateLimitPolicy;
  _count?: {
    apiKeys: number;
    requestLogs: number;
  };
}

export interface ApiKey {
  id: string;
  projectId: string;
  name: string;
  keyPrefix: string;
  status: ApiKeyStatus;
  lastUsedAt?: string;
  expiresAt?: string;
  createdAt: string;
  revokedAt?: string;
}

export interface ApiRequestLog {
  id: string;
  requestId: string;
  projectId: string;
  apiKeyId?: string;
  method: string;
  path: string;
  statusCode: number;
  responseTimeMs: number;
  requestTimestamp: string;
  userAgent?: string;
  ipAddress?: string;
  errorCode?: string;
  apiKey?: {
    id: string;
    name: string;
    keyPrefix: string;
  };
}

export interface UsageSummary {
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  rateLimitedRequests: number;
  averageLatencyMs: number;
  successRate: number;
  methodBreakdown: Record<string, number>;
  statusBreakdown: Record<number, number>;
  endpointBreakdown: Record<string, number>;
}

export interface GlobalAdminAnalytics {
  totalRequests: number;
  successfulRequests: number;
  errorRequests: number;
  rateLimitedRequests: number;
  averageLatencyMs: number;
}

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  pagination?: Pagination;
}
