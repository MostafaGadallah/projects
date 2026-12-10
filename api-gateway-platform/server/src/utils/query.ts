import { BadRequestError } from './errors';

/**
 * Query strings arrive as text, so `Number(req.query.page)` turns a typo into
 * NaN and Prisma answers with a 500. These helpers clamp to a sane range and
 * fall back instead.
 */
export function parsePositiveInt(value: unknown, fallback: number, max = 1000): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(1, Math.trunc(parsed)));
}

export function parseOptionalInt(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : undefined;
}

export function parseOptionalDate(value: unknown): Date | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

/**
 * A date filter that is present but unreadable is a client mistake. Ignoring it
 * answered for a window nobody asked for, and on the usage summary an invalid
 * Date reached Prisma and came back as a 500.
 */
export function parseDateFilter(value: unknown, field: string): Date | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const parsed = new Date(String(value));
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestError(`${field} must be a valid ISO date`, 'INVALID_DATE_FILTER');
  }
  return parsed;
}
