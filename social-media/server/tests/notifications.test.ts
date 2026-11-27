import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { cleanDatabase } from './setup';

const app = createApp();

describe('Notifications API Module', () => {
  let token1: string;
  let user1Id: string;
  let token2: string;
  let user2Id: string;
  let postId: string;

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

    const p = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${token1}`)
      .send({ content: 'Post by user 1' });
    postId = p.body.data.id;
  });

  it('should create notifications when actions happen', async () => {
    // User 2 likes User 1 post
    await request(app)
      .post(`/api/posts/${postId}/like`)
      .set('Authorization', `Bearer ${token2}`);

    // User 2 follows User 1
    await request(app)
      .post(`/api/users/${user1Id}/follow`)
      .set('Authorization', `Bearer ${token2}`);

    const res = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${token1}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBe(2);
  });

  it('should mark a single notification as read', async () => {
    await request(app)
      .post(`/api/posts/${postId}/like`)
      .set('Authorization', `Bearer ${token2}`);

    const notifRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${token1}`);

    const notifId = notifRes.body.data[0].id;

    const res = await request(app)
      .patch(`/api/notifications/${notifId}/read`)
      .set('Authorization', `Bearer ${token1}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('should mark all notifications as read', async () => {
    await request(app)
      .post(`/api/posts/${postId}/like`)
      .set('Authorization', `Bearer ${token2}`);

    const res = await request(app)
      .patch('/api/notifications/read-all')
      .set('Authorization', `Bearer ${token1}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});
