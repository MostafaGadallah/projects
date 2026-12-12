import type { Server as HttpServer } from "http";
import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { prisma } from "../config/prisma";
import { UserRole, UserStatus } from "../types";

/**
 * Live ticket conversations.
 *
 * A customer and the agent handling their ticket both watch one ticket room, so
 * a reply appears on the other side without a refresh. Internal notes go to a
 * staff-only room instead: the REST API already refuses to show a customer an
 * internal note, and the socket must not be a way around that.
 */

let io: Server | null = null;

export const ticketRoom = (ticketId: string): string => `ticket:${ticketId}`;
export const ticketStaffRoom = (ticketId: string): string => `ticket:${ticketId}:staff`;

interface JwtPayload {
  userId: string;
  role: string;
}

export function initRealtime(httpServer: HttpServer): Server {
  io = new Server(httpServer, {
    cors: { origin: true, credentials: true },
  });

  io.use(async (socket, next) => {
    try {
      const token =
        (socket.handshake.auth?.token as string | undefined) ??
        (socket.handshake.headers.authorization?.startsWith("Bearer ")
          ? socket.handshake.headers.authorization.slice(7)
          : undefined);

      if (!token) return next(new Error("Authentication token is required"));

      const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { id: true, role: true, status: true },
      });

      if (!user || user.status !== UserStatus.ACTIVE) {
        return next(new Error("Account is not active"));
      }

      socket.data.userId = user.id;
      socket.data.role = user.role;
      next();
    } catch {
      next(new Error("Invalid or expired authentication token"));
    }
  });

  io.on("connection", (socket) => {
    const role = socket.data.role as string;
    const isStaff = role === UserRole.AGENT || role === UserRole.ADMIN;

    socket.on("ticket:subscribe", async (payload: { ticketId?: string }) => {
      const ticketId = payload?.ticketId;
      if (!ticketId) return;

      const ticket = await prisma.supportTicket.findUnique({
        where: { id: ticketId },
        select: { id: true, customerId: true },
      });
      if (!ticket) return;

      if (!isStaff && ticket.customerId !== socket.data.userId) return;

      socket.join(ticketRoom(ticket.id));
      if (isStaff) socket.join(ticketStaffRoom(ticket.id));
    });

    socket.on("ticket:unsubscribe", (payload: { ticketId?: string }) => {
      if (!payload?.ticketId) return;
      socket.leave(ticketRoom(payload.ticketId));
      socket.leave(ticketStaffRoom(payload.ticketId));
    });
  });

  return io;
}

/** A public reply goes to everyone watching the ticket. No-op before init. */
export function publishTicketMessage(ticketId: string, message: unknown): void {
  io?.to(ticketRoom(ticketId)).emit("ticket:message", message);
}

/** An internal note only reaches agents and admins watching the ticket. */
export function publishInternalNote(ticketId: string, message: unknown): void {
  io?.to(ticketStaffRoom(ticketId)).emit("ticket:internal-note", message);
}

export const getIO = (): Server | null => io;
