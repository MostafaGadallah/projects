import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { cleanDatabase } from './setup';

const app = createApp();

describe('Comments API Module', () => {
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
      .send({ content: 'Post to comment on' });
    postId = p.body.data.id;
  });

  it('should create a comment on a post', async () => {
    const res = await request(app)
      .post(`/api/posts/${postId}/comments`)
      .set('Authorization', `Bearer ${token2}`)
      .send({ content: 'Great post!' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.content).toBe('Great post!');
    expect(res.body.data.author.username).toBe('user2');
  });

  it('should update own comment', async () => {
    const createRes = await request(app)
      .post(`/api/posts/${postId}/comments`)
      .set('Authorization', `Bearer ${token2}`)
      .send({ content: 'Initial comment' });

    const commentId = createRes.body.data.id;

    const res = await request(app)
      .patch(`/api/comments/${commentId}`)
      .set('Authorization', `Bearer ${token2}`)
      .send({ content: 'Edited comment' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.content).toBe('Edited comment');
  });

  it('should fail updating another user comment', async () => {
    const createRes = await request(app)
      .post(`/api/posts/${postId}/comments`)
      .set('Authorization', `Bearer ${token2}`)
      .send({ content: 'User 2 comment' });

    const commentId = createRes.body.data.id;

    const res = await request(app)
      .patch(`/api/comments/${commentId}`)
      .set('Authorization', `Bearer ${token1}`)
      .send({ content: 'Unauthorized edit' });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('should delete own comment successfully', async () => {
    const createRes = await request(app)
      .post(`/api/posts/${postId}/comments`)
      .set('Authorization', `Bearer ${token2}`)
      .send({ content: 'Comment to delete' });

    const commentId = createRes.body.data.id;

    const res = await request(app)
      .delete(`/api/comments/${commentId}`)
      .set('Authorization', `Bearer ${token2}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});
