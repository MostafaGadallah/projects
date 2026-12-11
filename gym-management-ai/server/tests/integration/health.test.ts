import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';

const app = createApp();

describe('Health Check', () => {
  it('reports healthy with the database up and no Redis configured', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('healthy');
    expect(response.body.timestamp).toBeTypeOf('string');
    expect(response.body.uptime).toBeTypeOf('number');
    // SQLite needs no server, so the database check must really pass.
    expect(response.body.checks.database.status).toBe('up');
    // Redis is optional and not configured in tests: it must not degrade health.
    expect(response.body.checks.redis.status).toBe('not_configured');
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

describe('route index', () => {
  it('serves the documented route list at the path the API root advertises', async () => {
    const root = await request(app).get('/api');
    expect(root.body.data.documentation).toBe('/api/docs');

    const docs = await request(app).get('/api/docs');
    expect(docs.status).toBe(200);
    const paths = docs.body.data.routes.map((route: { path: string }) => route.path);
    expect(paths).toContain('/api/members');
    expect(paths).toContain('/api/stats');
  });
});
