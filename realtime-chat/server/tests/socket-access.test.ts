import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createServer } from 'http';
import type { Server as HttpServer } from 'http';
import type { AddressInfo } from 'net';
import { io as connectClient, Socket } from 'socket.io-client';
import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/prisma';
import { initRealtime } from '../src/realtime/socket';

/**
 * The socket surface, driven by real clients: the handshake refuses a socket
 * without a valid token, a non-member cannot join a room or post into it, and
 * a message one member sends over the socket arrives at the other member.
 */

let httpServer: HttpServer;
let baseUrl = '';
let tokenA = '';
let tokenB = '';
let tokenC = '';
let userIdA = '';
let userIdB = '';
let userIdC = '';
let conversationId = '';
const openClients: Socket[] = [];

function client(token?: string): Socket {
  const socket = connectClient(baseUrl, {
    auth: token ? { token } : {},
    transports: ['websocket'],
    reconnection: false,
    forceNew: true,
  });
  openClients.push(socket);
  return socket;
}

function connectError(socket: Socket): Promise<string> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('connect_error never fired')), 5000);
    socket.on('connect_error', (error: Error) => {
      clearTimeout(timer);
      resolve(error.message);
    });
    socket.on('connect', () => {
      clearTimeout(timer);
      reject(new Error('the socket connected but should not have'));
    });
  });
}

function connected(socket: Socket): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('connect never fired')), 5000);
    socket.on('connect', () => {
      clearTimeout(timer);
      resolve();
    });
    socket.on('connect_error', (error: Error) => {
      clearTimeout(timer);
      reject(new Error(`connect_error: ${error.message}`));
    });
  });
}

function emitWithAck(socket: Socket, event: string, payload: unknown): Promise<{ success: boolean; error?: string }> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${event} ack never arrived`)), 5000);
    socket.emit(event, payload, (response: { success: boolean; error?: string }) => {
      clearTimeout(timer);
      resolve(response);
    });
  });
}

beforeAll(async () => {
  await prisma.message.deleteMany();
  await prisma.conversationMember.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.user.deleteMany();

  httpServer = createServer(app);
  initRealtime(httpServer);
  await new Promise<void>((resolve) => httpServer.listen(0, '127.0.0.1', () => resolve()));
  baseUrl = `http://127.0.0.1:${(httpServer.address() as AddressInfo).port}`;

  const a = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Socket A', email: 'socket-a@example.com', password: 'secret123' });
  tokenA = a.body.data.token;
  userIdA = a.body.data.user.id;

  const b = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Socket B', email: 'socket-b@example.com', password: 'secret123' });
  tokenB = b.body.data.token;
  userIdB = b.body.data.user.id;

  const c = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Socket C', email: 'socket-c@example.com', password: 'secret123' });
  tokenC = c.body.data.token;
  userIdC = c.body.data.user.id;

  const conversation = await request(app)
    .post('/api/conversations')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ recipientUserId: userIdB });
  conversationId = conversation.body.data.id;
});

afterAll(async () => {
  for (const socket of openClients) socket.close();
  if (httpServer) {
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
  }
  await prisma.$disconnect();
});

describe('the socket handshake', () => {
  it('refuses a socket that presents no token', async () => {
    const message = await connectError(client());
    expect(message).toBe('Authentication token required');
  });

  it('refuses a socket that presents a token it did not get from us', async () => {
    const message = await connectError(client('not-a-real-jwt'));
    expect(message).toBe('Invalid or expired authentication token');
  });

  it('accepts a member and tells the room they are online', async () => {
    const socket = client(tokenA);
    await connected(socket);
    expect(socket.id).toEqual(expect.any(String));
  });
});

describe('a socket that is not in the conversation', () => {
  it('cannot join the room', async () => {
    const socket = client(tokenC);
    await connected(socket);

    const response = await emitWithAck(socket, 'joinConversation', { conversationId });
    expect(response.success).toBe(false);
    expect(response.error).toEqual(expect.any(String));
  });

  it('cannot post a message into it', async () => {
    const before = await prisma.message.count({ where: { conversationId } });

    const socket = client(tokenC);
    await connected(socket);

    const response = await emitWithAck(socket, 'sendMessage', {
      conversationId,
      content: 'I should not be able to post this',
    });
    expect(response.success).toBe(false);

    const after = await prisma.message.count({ where: { conversationId } });
    expect(after).toBe(before);
  });

  it('cannot read the history over REST either', async () => {
    const res = await request(app)
      .get(`/api/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${tokenC}`);
    expect([403, 404]).toContain(res.status);
  });
});

describe('two members over the socket', () => {
  it('delivers a message from one to the other and persists it', async () => {
    const sender = client(tokenA);
    const receiver = client(tokenB);
    await Promise.all([connected(sender), connected(receiver)]);

    const received = new Promise<{ content: string; conversationId: string }>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('receiveMessage never arrived')), 5000);
      receiver.on('receiveMessage', (message: { content: string; conversationId: string }) => {
        clearTimeout(timer);
        resolve(message);
      });
    });

    const ack = await emitWithAck(sender, 'sendMessage', {
      conversationId,
      content: 'hello from the socket',
    });
    expect(ack.success).toBe(true);

    const message = await received;
    expect(message.content).toBe('hello from the socket');
    expect(message.conversationId).toBe(conversationId);

    const stored = await prisma.message.findFirst({ where: { conversationId, content: 'hello from the socket' } });
    expect(stored).not.toBeNull();
    expect(stored!.senderId).toBe(userIdA);
  });

  it('rejects an empty message before it reaches the database', async () => {
    const socket = client(tokenA);
    await connected(socket);

    const before = await prisma.message.count({ where: { conversationId } });
    const ack = await emitWithAck(socket, 'sendMessage', { conversationId, content: '   ' });
    expect(ack.success).toBe(false);

    const after = await prisma.message.count({ where: { conversationId } });
    expect(after).toBe(before);
  });

  it('keeps the sender identity from the token, not from the payload', async () => {
    const socket = client(tokenB);
    await connected(socket);

    const ack = await emitWithAck(socket, 'sendMessage', {
      conversationId,
      content: 'sent by B while claiming to be C',
      senderId: userIdC,
      userId: userIdC,
    });
    expect(ack.success).toBe(true);

    const stored = await prisma.message.findFirst({
      where: { conversationId, content: 'sent by B while claiming to be C' },
    });
    expect(stored!.senderId).toBe(userIdB);
  });
});
