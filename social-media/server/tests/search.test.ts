import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { cleanDatabase } from './setup';

const app = createApp();

describe('User search API Module', () => {
  let token: string;

  const register = (email: string, username: string, displayName: string) =>
    request(app).post('/api/auth/register').send({ email, username, password: 'Password123!', displayName });

  beforeEach(async () => {
    await cleanDatabase();

    const me = await register('searcher@example.com', 'searcher', 'Searcher Person');
    token = me.body.data.token;

    await register('layla@example.com', 'laylahassan', 'Layla Hassan');
    await register('omar@example.com', 'omar_f', 'Omar Farouk');
  });

  it('finds a user by the exact username', async () => {
    const res = await request(app).get('/api/users/search?q=laylahassan').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].username).toBe('laylahassan');
    expect(res.body.pagination.total).toBe(1);
  });

  it('matches the username regardless of case in the query', async () => {
    const upper = await request(app).get('/api/users/search?q=LAYLAHASSAN').set('Authorization', `Bearer ${token}`);
    expect(upper.status).toBe(200);
    expect(upper.body.data.map((u: { username: string }) => u.username)).toEqual(['laylahassan']);
  });

  it('matches on the display name as well as the username', async () => {
    const res = await request(app).get('/api/users/search?q=farouk').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.map((u: { username: string }) => u.username)).toEqual(['omar_f']);
  });

  it('answers with an empty list when nothing matches', async () => {
    const res = await request(app).get('/api/users/search?q=nobodyhere').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
    expect(res.body.pagination.total).toBe(0);
  });

  it('rejects an empty query', async () => {
    const res = await request(app).get('/api/users/search?q=').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(400);
  });

  it('rejects an unauthenticated search', async () => {
    const res = await request(app).get('/api/users/search?q=layla');
    expect(res.status).toBe(401);
  });
});
