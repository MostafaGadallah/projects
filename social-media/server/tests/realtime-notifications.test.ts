import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { createServer } from 'http';
import type { Server as HttpServer } from 'http';
import request from 'supertest';
import { createApp } from '../src/app';
import { cleanDatabase } from './setup';
import { socketManager } from '../src/sockets/socketManager';

/**
 * A notification that is only written to the database is not a realtime
 * notification: the client finds it on its next fetch, not when it happens.
 * These tests attach the socket server and listen on what it sends to the
 * recipient's room.
 */

const app = createApp();
let httpServer: HttpServer;
let delivered: Array<{ room: string; payload: unknown }> = [];

beforeAll(() => {
  httpServer = createServer(app);
  const io = socketManager.init(httpServer);

  const originalTo = io.to.bind(io);
  (io as unknown as { to: (room: string) => unknown }).to = (room: string) => {
    const target = originalTo(room);
    return {
      emit: (event: string, payload: unknown) => {
        if (event === 'notification') delivered.push({ room, payload });
        return target;
      },
    };
  };
});

afterAll(async () => {
  if (httpServer) {
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
  }
});

beforeEach(async () => {
  await cleanDatabase();
  delivered = [];
});

async function twoUsers() {
  const u1 = await request(app).post('/api/auth/register').send({
    email: 'owner@example.com',
    username: 'owner',
    password: 'Password123!',
    displayName: 'Owner',
  });
  const u2 = await request(app).post('/api/auth/register').send({
    email: 'actor@example.com',
    username: 'actor',
    password: 'Password123!',
    displayName: 'Actor',
  });
  const post = await request(app)
    .post('/api/posts')
    .set('Authorization', `Bearer ${u1.body.data.token}`)
    .send({ content: 'Post by the owner' });

  return {
    ownerId: u1.body.data.user.id as string,
    actorToken: u2.body.data.token as string,
    actorId: u2.body.data.user.id as string,
    postId: post.body.data.id as string,
  };
}

describe('notifications arrive over the socket', () => {
  it('sends a like notification to the post owner', async () => {
    const { ownerId, actorToken, postId } = await twoUsers();

    const like = await request(app)
      .post(`/api/posts/${postId}/like`)
      .set('Authorization', `Bearer ${actorToken}`);
    expect(like.status).toBe(200);

    expect(delivered).toHaveLength(1);
    expect(delivered[0]!.room).toBe(`user:${ownerId}`);
    expect((delivered[0]!.payload as { type: string }).type).toBe('LIKE');
  });

  it('sends a comment notification to the post owner', async () => {
    const { ownerId, actorToken, postId } = await twoUsers();

    const comment = await request(app)
      .post(`/api/posts/${postId}/comments`)
      .set('Authorization', `Bearer ${actorToken}`)
      .send({ content: 'Nice post' });
    expect(comment.status).toBe(201);

    expect(delivered).toHaveLength(1);
    expect(delivered[0]!.room).toBe(`user:${ownerId}`);
    expect((delivered[0]!.payload as { type: string }).type).toBe('COMMENT');
  });

  it('sends a follow notification to the person followed', async () => {
    const { ownerId, actorToken } = await twoUsers();

    const follow = await request(app)
      .post(`/api/users/${ownerId}/follow`)
      .set('Authorization', `Bearer ${actorToken}`);
    expect(follow.status).toBe(200);

    expect(delivered).toHaveLength(1);
    expect(delivered[0]!.room).toBe(`user:${ownerId}`);
    expect((delivered[0]!.payload as { type: string }).type).toBe('FOLLOW');
  });

  it('sends nothing when someone likes their own post', async () => {
    const u1 = await request(app).post('/api/auth/register').send({
      email: 'solo@example.com',
      username: 'solo',
      password: 'Password123!',
      displayName: 'Solo',
    });
    const post = await request(app)
      .post('/api/posts')
      .set('Authorization', `Bearer ${u1.body.data.token}`)
      .send({ content: 'Talking to myself' });

    await request(app)
      .post(`/api/posts/${post.body.data.id}/like`)
      .set('Authorization', `Bearer ${u1.body.data.token}`);

    expect(delivered).toHaveLength(0);
  });
});
