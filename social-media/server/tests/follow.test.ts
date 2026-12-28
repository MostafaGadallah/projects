import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { cleanDatabase } from './setup';

const app = createApp();

describe('Follow System API Module', () => {
  let token1: string;
  let user1Id: string;
  let token2: string;
  let user2Id: string;

  beforeEach(async () => {
    await cleanDatabase();

    const u1 = await request(app).post('/api/auth/register').send({
      email: 'user1@example.com',
      username: 'user1',
      password: 'Password123!',
      displayName: 'User One',
    });
    token1 = u1.body.data.token;
    user1Id = u1.body.data.user.id;

    const u2 = await request(app).post('/api/auth/register').send({
      email: 'user2@example.com',
      username: 'user2',
      password: 'Password123!',
      displayName: 'User Two',
    });
    token2 = u2.body.data.token;
    user2Id = u2.body.data.user.id;
  });

  it('should follow another user successfully', async () => {
    const res = await request(app)
      .post(`/api/users/${user2Id}/follow`)
      .set('Authorization', `Bearer ${token1}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.isFollowing).toBe(true);
  });

  it('answers two follows that arrive together with one follow and one notification', async () => {
    const [first, second] = await Promise.all([
      request(app).post(`/api/users/${user2Id}/follow`).set('Authorization', `Bearer ${token1}`),
      request(app).post(`/api/users/${user2Id}/follow`).set('Authorization', `Bearer ${token1}`),
    ]);

    expect([first.status, second.status].every((status) => status === 200)).toBe(true);

    const notifications = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${token2}`);
    const follows = notifications.body.data.filter(
      (item: { type: string }) => item.type === 'FOLLOW'
    );
    expect(follows).toHaveLength(1);
  });

  it('should handle duplicate follow cleanly', async () => {
    await request(app)
      .post(`/api/users/${user2Id}/follow`)
      .set('Authorization', `Bearer ${token1}`);

    const res = await request(app)
      .post(`/api/users/${user2Id}/follow`)
      .set('Authorization', `Bearer ${token1}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.isFollowing).toBe(true);
  });

  it('should fail when user attempts to follow self', async () => {
    const res = await request(app)
      .post(`/api/users/${user1Id}/follow`)
      .set('Authorization', `Bearer ${token1}`);

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('BAD_REQUEST');
  });

  it('should unfollow user successfully', async () => {
    await request(app)
      .post(`/api/users/${user2Id}/follow`)
      .set('Authorization', `Bearer ${token1}`);

    const res = await request(app)
      .delete(`/api/users/${user2Id}/follow`)
      .set('Authorization', `Bearer ${token1}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.isFollowing).toBe(false);
  });
});
