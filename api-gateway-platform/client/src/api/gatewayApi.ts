import axios from 'axios';

export interface GatewayTestRequest {
  projectId: string;
  subPath: string; // e.g. "demo-api/products"
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  apiKey: string;
  body?: any;
}

export interface GatewayTestResponse {
  status: number;
  statusText: string;
  responseTimeMs: number;
  headers: Record<string, string>;
  data: any;
  requestId?: string;
  rateLimitLimit?: string;
  rateLimitRemaining?: string;
  rateLimitReset?: string;
}

export const gatewayApi = {
  async executeGatewayRequest(req: GatewayTestRequest): Promise<GatewayTestResponse> {
    const cleanSubPath = req.subPath.replace(/^\/+/, '');
    const url = `/gateway/${req.projectId}/${cleanSubPath}`;
    const startTime = performance.now();

    try {
      const res = await axios({
        method: req.method,
        url,
        headers: {
          'X-API-Key': req.apiKey,
          'Content-Type': 'application/json',
        },
        data: req.method !== 'GET' ? req.body : undefined,
        validateStatus: () => true, // Don't throw on 4xx/5xx status codes so console can display real status
      });

      const responseTimeMs = Math.round(performance.now() - startTime);

      return {
        status: res.status,
        statusText: res.statusText,
        responseTimeMs,
        headers: res.headers as Record<string, string>,
        data: res.data,
        requestId: (res.headers['x-request-id'] || res.headers['X-Request-ID']) as string,
        rateLimitLimit: (res.headers['x-ratelimit-limit'] || res.headers['X-RateLimit-Limit']) as string,
        rateLimitRemaining: (res.headers['x-ratelimit-remaining'] || res.headers['X-RateLimit-Remaining']) as string,
        rateLimitReset: (res.headers['x-ratelimit-reset'] || res.headers['X-RateLimit-Reset']) as string,
      };
    } catch (err: any) {
      const responseTimeMs = Math.round(performance.now() - startTime);
      return {
        status: 500,
        statusText: 'Network Error',
        responseTimeMs,
        headers: {},
        data: {
          success: false,
          error: {
            code: 'CLIENT_NETWORK_ERROR',
            message: err.message || 'Failed to connect to gateway',
          },
        },
      };
    }
  },
};
