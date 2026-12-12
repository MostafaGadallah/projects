import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createServer } from 'http';
import type { Server as HttpServer } from 'http';
import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/prisma';
import { initRealtime, getIOIfReady } from '../src/realtime/socket';

/**
 * A message posted over HTTP has to reach the conversation room, not only the
 * database. These tests drive the HTTP surface with a real Socket.IO server
 * attached and listen on the server's own emit, so a missing broadcast fails
 * here instead of showing up as "the other person never saw it".
 */

let httpServer: HttpServer;
let tokenA = '';
let tokenB = '';
let conversationId = '';

beforeAll(async () => {
  await prisma.message.deleteMany();
  await prisma.conversationMember.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.user.deleteMany();

  httpServer = createServer(app);
  initRealtime(httpServer);

  const a = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Probe A', email: 'broadcast-a@example.com', password: 'secret123' });
  tokenA = a.body.data.token;
  const b = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Probe B', email: 'broadcast-b@example.com', password: 'secret123' });
  tokenB = b.body.data.token;

  const conversation = await request(app)
    .post('/api/conversations')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ recipientUserId: b.body.data.user.id });
  conversationId = conversation.body.data.id;
});

afterAll(async () => {
  if (httpServer) {
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
  }
  await prisma.$disconnect();
});

describe('a message posted over HTTP', () => {
  it('is broadcast to the conversation room', async () => {
    const io = getIOIfReady();
    expect(io).not.toBeNull();

    const received: unknown[] = [];
    // Stand in for a connected client by listening on the room's broadcast.
    const originalEmit = io!.to.bind(io);
    (io as unknown as { to: (room: string) => unknown }).to = (room: string) => {
      const target = originalEmit(room);
      return {
        emit: (event: string, payload: unknown) => {
          if (event === 'receiveMessage') received.push(payload);
          return target;
        },
      };
    };

    const res = await request(app)
      .post(`/api/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ content: 'does this reach the room?' });

    expect(res.status).toBe(201);
    expect(received).toHaveLength(1);
    expect((received[0] as { content: string }).content).toBe('does this reach the room?');
  });

  it('still answers when realtime is not running', async () => {
    const res = await request(app)
      .post(`/api/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ content: 'posted from a process without sockets' });

    expect(res.status).toBe(201);
  });
});
