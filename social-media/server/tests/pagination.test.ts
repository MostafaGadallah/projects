import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { cleanDatabase } from './setup';

const app = createApp();

describe('paging and profile input', () => {
  let token: string;
  let otherId: string;
  let otherToken: string;

  beforeEach(async () => {
    await cleanDatabase();

    const me = await request(app).post('/api/auth/register').send({
      email: 'pager@example.com',
      username: 'pager',
      password: 'Password123!',
      displayName: 'Pager',
    });
    token = me.body.data.token;

    const other = await request(app).post('/api/auth/register').send({
      email: 'other@example.com',
      username: 'other',
      password: 'Password123!',
      displayName: 'Other',
    });
    otherId = other.body.data.user.id;
    otherToken = other.body.data.token;

    await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${token}`)
      .send({ content: 'A post to page through' });
  });

  it('a non-numeric page on the feed is a 400, not a 500', async () => {
    const res = await request(app)
      .get('/api/posts/feed?page=abc&limit=abc')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('a non-numeric page on followers and following is a 400', async () => {
    for (const path of [`/api/users/${otherId}/followers`, `/api/users/${otherId}/following`]) {
      const res = await request(app).get(`${path}?page=abc`);
      expect(res.status).toBe(400);
    }
  });

  it('a non-numeric page on notifications is a 400', async () => {
    const res = await request(app)
      .get('/api/notifications?page=abc&limit=abc')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(400);
  });

  it('a non-numeric page on search is a 400', async () => {
    const res = await request(app)
      .get('/api/users/search?q=oth&page=abc')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(400);
  });

  it('an oversized page size is capped instead of honoured', async () => {
    const res = await request(app)
      .get('/api/posts/feed?limit=9999')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.pagination.limit).toBe(50);
  });

  it('a real page still returns its own slice', async () => {
    const res = await request(app)
      .get('/api/posts/feed?page=1&limit=1')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.pagination.page).toBe(1);
    expect(res.body.pagination.limit).toBe(1);
    expect(res.body.data).toHaveLength(1);
  });

  it('a profile update that tries to change the username is refused, not silently ignored', async () => {
    const res = await request(app)
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ username: 'renamed' });
    expect(res.status).toBe(400);

    const profile = await request(app).get('/api/users/pager');
    expect(profile.body.data.username).toBe('pager');
  });

  it('a profile update of the fields it does own still works', async () => {
    const res = await request(app)
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ displayName: 'Pager Renamed', bio: 'Testing the profile' });
    expect(res.status).toBe(200);
    expect(res.body.data.displayName).toBe('Pager Renamed');
    expect(res.body.data.bio).toBe('Testing the profile');
  });

  it('an empty profile update is accepted and changes nothing', async () => {
    const res = await request(app)
      .patch('/api/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({});
    expect(res.status).toBe(200);
    expect(res.body.data.username).toBe('pager');
  });

  it('comments and notifications keep working with real paging', async () => {
    const feed = await request(app)
      .get('/api/posts/feed')
      .set('Authorization', `Bearer ${token}`);
    const postId = feed.body.data[0].id;

    const comment = await request(app)
      .post(`/api/posts/${postId}/comments`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ content: 'A comment for the other user' });
    expect([200, 201]).toContain(comment.status);

    const notifications = await request(app)
      .get('/api/notifications?page=1&limit=5')
      .set('Authorization', `Bearer ${token}`);
    expect(notifications.status).toBe(200);
    expect(notifications.body.pagination.limit).toBe(5);
  });
});
