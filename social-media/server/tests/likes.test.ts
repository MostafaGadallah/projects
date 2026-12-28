import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { cleanDatabase } from './setup';

const app = createApp();

describe('Likes API Module', () => {
  let token1: string;
  let token2: string;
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

    const u2 = await request(app).post('/api/auth/register').send({
      email: 'user2@example.com',
      username: 'user2',
      password: 'Password123!',
      displayName: 'User Two',
    });
    token2 = u2.body.data.token;

    const p = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${token1}`)
      .send({ content: 'Post to like' });
    postId = p.body.data.id;
  });

  it('should like a post and increment like count', async () => {
    const res = await request(app)
      .post(`/api/posts/${postId}/like`)
      .set('Authorization', `Bearer ${token2}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.isLiked).toBe(true);
    expect(res.body.data.likeCount).toBe(1);
  });

  it('answers two likes that arrive together with one like and no 500', async () => {
    const [first, second] = await Promise.all([
      request(app).post(`/api/posts/${postId}/like`).set('Authorization', `Bearer ${token2}`),
      request(app).post(`/api/posts/${postId}/like`).set('Authorization', `Bearer ${token2}`),
    ]);

    expect([first.status, second.status].every((status) => status === 200)).toBe(true);

    const post = await request(app)
      .get(`/api/posts/${postId}`)
      .set('Authorization', `Bearer ${token2}`);
    expect(post.body.data.likeCount).toBe(1);
  });

  it('should handle duplicate likes cleanly', async () => {
    await request(app)
      .post(`/api/posts/${postId}/like`)
      .set('Authorization', `Bearer ${token2}`);

    const res = await request(app)
      .post(`/api/posts/${postId}/like`)
      .set('Authorization', `Bearer ${token2}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.likeCount).toBe(1);
  });

  it('should unlike a post successfully', async () => {
    await request(app)
      .post(`/api/posts/${postId}/like`)
      .set('Authorization', `Bearer ${token2}`);

    const res = await request(app)
      .delete(`/api/posts/${postId}/like`)
      .set('Authorization', `Bearer ${token2}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.isLiked).toBe(false);
    expect(res.body.data.likeCount).toBe(0);
  });
});
