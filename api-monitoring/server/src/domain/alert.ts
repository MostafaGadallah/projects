import { z } from 'zod';

/**
 * Alert types and alert metadata encoding.
 *
 * The database stores both as plain columns (a string and a JSON document in a
 * text column) instead of a PostgreSQL enum and a JSON column, so the project
 * runs on SQLite with one command and no database server. Everything that needs
 * to know the allowed values or how metadata is encoded lives here: swap this
 * file for a Prisma enum plus a Json column and nothing else has to change.
 */
export const ALERT_TYPES = ['FAILURE', 'RECOVERY'] as const;

export type AlertType = (typeof ALERT_TYPES)[number];

export const ALERT_TYPE: { readonly FAILURE: 'FAILURE'; readonly RECOVERY: 'RECOVERY' } = {
  FAILURE: 'FAILURE',
  RECOVERY: 'RECOVERY',
};

export const alertTypeSchema = z.enum(ALERT_TYPES);

export type AlertMetadata = Record<string, unknown>;

/** Turns the metadata object into the string the column holds. */
export function serializeMetadata(metadata?: AlertMetadata | null): string | null {
  if (metadata === undefined || metadata === null) return null;
  return JSON.stringify(metadata);
}

/** Reads the column back into an object, tolerating old or malformed rows. */
export function parseMetadata(value: string | null): AlertMetadata | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value);
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return parsed as AlertMetadata;
  } catch {
    return null;
  }
}

interface StoredAlert {
  type: string;
  metadata: string | null;
  [key: string]: unknown;
}

/** API shape: the type as a validated literal and the metadata as an object. */
export function toAlertResponse<T extends StoredAlert>(alert: T) {
  return {
    ...alert,
    type: alertTypeSchema.catch('FAILURE').parse(alert.type),
    metadata: parseMetadata(alert.metadata),
  };
}
