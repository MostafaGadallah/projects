import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { cleanDatabase } from './setup';

const app = createApp();

describe('Posts API Module', () => {
  let user1Token: string;
  let user2Token: string;
  let user1Id: string;

  beforeEach(async () => {
    await cleanDatabase();

    const u1 = await request(app).post('/api/auth/register').send({
      email: 'user1@example.com',
      username: 'user1',
      password: 'Password123!',
      displayName: 'User One',
    });
    user1Token = u1.body.data.token;
    user1Id = u1.body.data.user.id;

    const u2 = await request(app).post('/api/auth/register').send({
      email: 'user2@example.com',
      username: 'user2',
      password: 'Password123!',
      displayName: 'User Two',
    });
    user2Token = u2.body.data.token;
  });

  it('should create a new post successfully', async () => {
    const res = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({
        content: 'Hello World post!',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.content).toBe('Hello World post!');
    expect(res.body.data.author.username).toBe('user1');
  });

  it('should read a post by ID', async () => {
    const createRes = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ content: 'Post to read' });

    const postId = createRes.body.data.id;

    const res = await request(app).get(`/api/posts/${postId}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBe(postId);
    expect(res.body.data.likeCount).toBe(0);
    expect(res.body.data.commentCount).toBe(0);
  });

  it('should update own post successfully', async () => {
    const createRes = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ content: 'Original content' });

    const postId = createRes.body.data.id;

    const res = await request(app)
      .patch(`/api/posts/${postId}`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ content: 'Updated content' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.content).toBe('Updated content');
  });

  it('should fail updating another user post', async () => {
    const createRes = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ content: 'User 1 content' });

    const postId = createRes.body.data.id;

    const res = await request(app)
      .patch(`/api/posts/${postId}`)
      .set('Authorization', `Bearer ${user2Token}`)
      .send({ content: 'Hacked content' });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('should delete own post successfully', async () => {
    const createRes = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ content: 'Post to delete' });

    const postId = createRes.body.data.id;

    const res = await request(app)
      .delete(`/api/posts/${postId}`)
      .set('Authorization', `Bearer ${user1Token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('should return feed with pagination', async () => {
    await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ content: 'Feed Post 1' });

    await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ content: 'Feed Post 2' });

    const res = await request(app)
      .get('/api/posts/feed?page=1&limit=1')
      .set('Authorization', `Bearer ${user1Token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBe(1);
    expect(res.body.pagination).toBeDefined();
    expect(res.body.pagination.total).toBe(2);
  });
});
