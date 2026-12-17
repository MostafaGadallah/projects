import type { Server as HttpServer } from 'http';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { prisma } from '../config/database';
import type { UserPayload } from '../types';

/**
 * Live tracking over sockets.
 *
 * A customer watches one delivery, so a socket joins the room for that delivery
 * and receives a `tracking:update` whenever the courier submits a checkpoint.
 * Without this the client had to poll the tracking endpoint to see a courier
 * move, which is what the project already claimed it did not do.
 */

let io: Server | null = null;

export interface TrackingUpdate {
  deliveryId: string;
  trackingNumber: string;
  status: string;
  latitude: number | null;
  longitude: number | null;
  note?: string | null;
  createdAt: string;
}

export const deliveryRoom = (deliveryId: string): string => `delivery:${deliveryId}`;

export function initRealtime(httpServer: HttpServer): Server {
  io = new Server(httpServer, {
    cors: {
      origin: true,
      credentials: true,
    },
  });

  // The handshake carries the same JWT the REST API uses, so a socket can only
  // watch a delivery the API would show that account.
  io.use(async (socket, next) => {
    try {
      const token =
        (socket.handshake.auth?.token as string | undefined) ??
        (socket.handshake.headers.authorization?.startsWith('Bearer ')
          ? socket.handshake.headers.authorization.slice(7)
          : undefined);

      if (!token) return next(new Error('Authentication token required'));

      const decoded = jwt.verify(token, env.JWT_SECRET) as UserPayload;
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { id: true, role: true, status: true },
      });

      if (!user || user.status !== 'ACTIVE') return next(new Error('Account is not active'));

      socket.data.userId = user.id;
      socket.data.role = user.role;
      next();
    } catch {
      next(new Error('Invalid or expired authentication token'));
    }
  });

  io.on('connection', (socket) => {
    socket.on('tracking:subscribe', async (payload: { deliveryId?: string }) => {
      const deliveryId = payload?.deliveryId;
      if (!deliveryId) return;

      const delivery = await prisma.delivery.findUnique({
        where: { id: deliveryId },
        select: { id: true, customerId: true, driverId: true },
      });
      if (!delivery) return;

      const userId = socket.data.userId as string;
      const role = socket.data.role as string;
      const mayWatch =
        role === 'ADMIN' ||
        delivery.customerId === userId ||
        delivery.driverId === userId;

      if (!mayWatch) return;

      socket.join(deliveryRoom(delivery.id));
    });

    socket.on('tracking:unsubscribe', (payload: { deliveryId?: string }) => {
      if (payload?.deliveryId) socket.leave(deliveryRoom(payload.deliveryId));
    });
  });

  return io;
}

/** Sends a checkpoint to everyone watching that delivery. No-op before init. */
export function publishTrackingUpdate(update: TrackingUpdate): void {
  io?.to(deliveryRoom(update.deliveryId)).emit('tracking:update', update);
}

export const getIO = (): Server | null => io;
