import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';

const app = createApp();

describe('Health Check', () => {
  it('GET /health should return health status', async () => {
    const response = await request(app).get('/health');

    // Status may be degraded/unhealthy if DB/Redis aren't running,
    // but the endpoint itself should always respond
    expect(response.status).toBeLessThanOrEqual(503);
    expect(response.body).toHaveProperty('status');
    expect(response.body).toHaveProperty('timestamp');
    expect(response.body).toHaveProperty('uptime');
    expect(response.body).toHaveProperty('checks');
    expect(response.body.checks).toHaveProperty('database');
    expect(response.body.checks).toHaveProperty('redis');
    expect(['healthy', 'degraded', 'unhealthy']).toContain(response.body.status);
  });

  it('GET /api should return API info', async () => {
    const response = await request(app).get('/api');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      data: {
        name: 'Gym Management & AI Coaching Platform API',
        version: '1.0.0',
        documentation: '/api/docs',
      },
    });
  });

  it('GET /nonexistent should return 404 with error format', async () => {
    const response = await request(app).get('/nonexistent');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      success: false,
      error: {
        code: 'ENDPOINT_NOT_FOUND',
        message: 'The requested endpoint does not exist',
      },
    });
  });
});
