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
 * What happens to a conversation that is opened after the two people are
 * already connected: their sockets have to end up in the new room, otherwise
 * the chat only works after a reconnect. Also covers the room-wide signals
 * nothing exercised yet: typing, read receipts and presence across several
 * sockets of the same user.
 */

let httpServer: HttpServer;
let baseUrl = '';
const tokens: Record<string, string> = {};
const userIds: Record<string, string> = {};
const openClients: Socket[] = [];

function client(who: string): Socket {
  const socket = connectClient(baseUrl, {
    auth: { token: tokens[who] },
    transports: ['websocket'],
    reconnection: false,
    forceNew: true,
  });
  openClients.push(socket);
  return socket;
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

function emitWithAck(
  socket: Socket,
  event: string,
  payload: unknown
): Promise<{ success: boolean; error?: string; data?: any }> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${event} ack never arrived`)), 5000);
    socket.emit(event, payload, (response: { success: boolean; error?: string; data?: any }) => {
      clearTimeout(timer);
      resolve(response);
    });
  });
}

/** Resolves with the first payload of `event`, or null if nothing arrives in time. */
function nextEvent<T = any>(socket: Socket, event: string, waitMs = 1200): Promise<T | null> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      socket.off(event, handler);
      resolve(null);
    }, waitMs);
    const handler = (payload: T) => {
      clearTimeout(timer);
      socket.off(event, handler);
      resolve(payload);
    };
    socket.on(event, handler);
  });
}

function closeAll(): void {
  while (openClients.length) openClients.pop()!.close();
}

async function register(who: string): Promise<void> {
  const response = await request(app)
    .post('/api/auth/register')
    .send({ name: `Rooms ${who}`, email: `rooms-${who}@example.com`, password: 'secret123' });
  tokens[who] = response.body.data.token;
  userIds[who] = response.body.data.user.id;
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

  await register('alice');
  await register('bob');
  await register('watcher');
});

afterAll(async () => {
  closeAll();
  if (httpServer) {
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
  }
  await prisma.$disconnect();
});

describe('a conversation opened while both people are connected', () => {
  it('delivers a message sent over the socket without a reconnect', async () => {
    const alice = client('alice');
    const bob = client('bob');
    await Promise.all([connected(alice), connected(bob)]);

    const opened = await request(app)
      .post('/api/conversations')
      .set('Authorization', `Bearer ${tokens.alice}`)
      .send({ recipientUserId: userIds.bob });
    expect(opened.status).toBe(201);
    const conversationId = opened.body.data.id;

    const delivered = nextEvent(bob, 'receiveMessage', 2000);
    const ack = await emitWithAck(alice, 'sendMessage', {
      conversationId,
      content: 'first words in a brand new thread',
    });
    expect(ack.success).toBe(true);

    const message = await delivered;
    expect(message).not.toBeNull();
    expect(message.content).toBe('first words in a brand new thread');
    expect(message.conversationId).toBe(conversationId);

    closeAll();
  });
});

describe('typing', () => {
  it('reaches the other member and carries who is typing', async () => {
    const alice = client('alice');
    const bob = client('bob');
    await Promise.all([connected(alice), connected(bob)]);

    const opened = await request(app)
      .post('/api/conversations')
      .set('Authorization', `Bearer ${tokens.alice}`)
      .send({ recipientUserId: userIds.bob });
    const conversationId = opened.body.data.id;

    const seen = nextEvent(alice, 'typing');
    bob.emit('typing', { conversationId });
    const payload = await seen;

    expect(payload).not.toBeNull();
    expect(payload.userId).toBe(userIds.bob);
    expect(payload.userName).toBe('Rooms bob');

    closeAll();
  });

  it('is dropped when the sender is not in the conversation', async () => {
    const alice = client('alice');
    const watcher = client('watcher');
    await Promise.all([connected(alice), connected(watcher)]);

    const opened = await request(app)
      .post('/api/conversations')
      .set('Authorization', `Bearer ${tokens.alice}`)
      .send({ recipientUserId: userIds.bob });
    const conversationId = opened.body.data.id;

    const seen = nextEvent(alice, 'typing', 800);
    watcher.emit('typing', { conversationId });
    expect(await seen).toBeNull();

    closeAll();
  });
});

describe('a read receipt', () => {
  it('is stored once and broadcast to the room, even when repeated', async () => {
    const alice = client('alice');
    const bob = client('bob');
    await Promise.all([connected(alice), connected(bob)]);

    const opened = await request(app)
      .post('/api/conversations')
      .set('Authorization', `Bearer ${tokens.alice}`)
      .send({ recipientUserId: userIds.bob });
    const conversationId = opened.body.data.id;

    const sent = await request(app)
      .post(`/api/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${tokens.alice}`)
      .send({ content: 'did you see this?' });
    const messageId = sent.body.data.id;

    const firstBroadcast = nextEvent(alice, 'messageRead');
    const first = await emitWithAck(bob, 'messageRead', { conversationId, messageId });
    expect(first.success).toBe(true);
    const firstPayload = await firstBroadcast;
    expect(firstPayload).not.toBeNull();
    expect(firstPayload.messageId).toBe(messageId);

    const stored = await prisma.message.findUnique({ where: { id: messageId } });
    expect(stored!.readAt).not.toBeNull();
    const firstReadAt = stored!.readAt!.getTime();

    // Reading it again must not move the timestamp the first reader set.
    const second = await emitWithAck(bob, 'messageRead', { conversationId, messageId });
    expect(second.success).toBe(true);
    const again = await prisma.message.findUnique({ where: { id: messageId } });
    expect(again!.readAt!.getTime()).toBe(firstReadAt);

    closeAll();
  });

  it('cannot be set by the message sender', async () => {
    const alice = client('alice');
    await connected(alice);

    const opened = await request(app)
      .post('/api/conversations')
      .set('Authorization', `Bearer ${tokens.alice}`)
      .send({ recipientUserId: userIds.bob });
    const conversationId = opened.body.data.id;

    const sent = await request(app)
      .post(`/api/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${tokens.alice}`)
      .send({ content: 'not read by anyone yet' });

    const ack = await emitWithAck(alice, 'messageRead', {
      conversationId,
      messageId: sent.body.data.id,
    });
    expect(ack.success).toBe(false);

    const stored = await prisma.message.findUnique({ where: { id: sent.body.data.id } });
    expect(stored!.readAt).toBeNull();

    closeAll();
  });

  it('cannot be set by someone outside the conversation', async () => {
    const alice = client('alice');
    const watcher = client('watcher');
    await Promise.all([connected(alice), connected(watcher)]);

    const opened = await request(app)
      .post('/api/conversations')
      .set('Authorization', `Bearer ${tokens.alice}`)
      .send({ recipientUserId: userIds.bob });
    const conversationId = opened.body.data.id;

    const sent = await request(app)
      .post(`/api/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${tokens.alice}`)
      .send({ content: 'private' });

    const ack = await emitWithAck(watcher, 'messageRead', {
      conversationId,
      messageId: sent.body.data.id,
    });
    expect(ack.success).toBe(false);

    const stored = await prisma.message.findUnique({ where: { id: sent.body.data.id } });
    expect(stored!.readAt).toBeNull();

    closeAll();
  });
});

describe('presence', () => {
  it('keeps a user online until their last socket closes', async () => {
    const watcher = client('watcher');
    await connected(watcher);

    const events: string[] = [];
    watcher.on('userOnline', (payload: { userId: string }) => {
      if (payload.userId === userIds.bob) events.push('online');
    });
    watcher.on('userOffline', (payload: { userId: string }) => {
      if (payload.userId === userIds.bob) events.push('offline');
    });

    const first = client('bob');
    await connected(first);
    expect(await nextEvent(watcher, 'userOnline', 1500)).not.toBeNull();

    const second = client('bob');
    await connected(second);

    first.close();
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(events).toEqual(['online']);

    second.close();
    await new Promise((resolve) => setTimeout(resolve, 400));
    expect(events).toEqual(['online', 'offline']);

    closeAll();
  });
});
