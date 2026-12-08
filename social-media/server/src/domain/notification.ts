import { z } from 'zod';

/**
 * Notification types.
 *
 * The database stores the type as a plain string column instead of a PostgreSQL
 * enum, so the project runs on SQLite with one command and no database server.
 * The allowed values live here and nowhere else: swap this module for a Prisma
 * enum and a schema change and the rest of the codebase is untouched.
 */
export const NOTIFICATION_TYPES = ['FOLLOW', 'LIKE', 'COMMENT'] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const NOTIFICATION_TYPE: {
  readonly FOLLOW: 'FOLLOW';
  readonly LIKE: 'LIKE';
  readonly COMMENT: 'COMMENT';
} = {
  FOLLOW: 'FOLLOW',
  LIKE: 'LIKE',
  COMMENT: 'COMMENT',
};

export const notificationTypeSchema = z.enum(NOTIFICATION_TYPES);

/** API shape: the stored string as a validated literal. */
export function toNotificationType(value: string): NotificationType {
  return notificationTypeSchema.catch('FOLLOW').parse(value);
}
