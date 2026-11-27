export interface MonitoredEndpoint {
  id: string;
  name: string;
  url: string;
  interval: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MonitoringCheck {
  id: string;
  endpointId: string;
  checkedAt: string;
  responseTime: number;
  statusCode: number | null;
  isSuccess: boolean;
  errorMessage: string | null;
}

export type AlertType = 'FAILURE' | 'RECOVERY';

export interface AlertEvent {
  id: string;
  endpointId: string;
  type: AlertType;
  message: string;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
  endpoint?: {
    name: string;
    url: string;
  };
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: PaginationMeta;
}

export interface GlobalOverview {
  totalEndpoints: number;
  activeEndpoints: number;
  onlineEndpoints: number;
  offlineEndpoints: number;
  unknownEndpoints: number;
  averageResponseTime: number;
  averageUptime: number;
  totalChecks: number;
  successfulChecks: number;
  failedChecks: number;
  recentFailures: (MonitoringCheck & { endpoint?: { name: string; url: string } })[];
}

export interface EndpointMetrics {
  totalChecks: number;
  successfulChecks: number;
  failedChecks: number;
  uptimePercentage: number;
  averageResponseTime: number;
  minimumResponseTime: number;
  maximumResponseTime: number;
  latestResponseTime: number | null;
  latestStatusCode: number | null;
  latestCheckTime: string | null;
  latestErrorMessage: string | null;
}

export interface EndpointStatsResponse {
  endpoint: {
    id: string;
    name: string;
    url: string;
    interval: number;
    isActive: boolean;
  };
  range: string;
  status: 'ONLINE' | 'OFFLINE' | 'UNKNOWN';
  metrics: EndpointMetrics;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  errors?: unknown;
}
