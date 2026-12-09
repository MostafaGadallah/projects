/**
 * Case-insensitive "contains" filter.
 *
 * SQLite's LIKE is already case-insensitive for ASCII, and Prisma rejects the
 * `mode` option on SQLite, so the filter is built here instead of inline. On
 * PostgreSQL add `mode: 'insensitive'` in this function and nothing else changes.
 */
export function containsInsensitive(value: string): { contains: string } {
  return { contains: value };
}
