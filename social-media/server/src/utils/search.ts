/**
 * Case-insensitive "contains" filter for user search.
 *
 * SQLite's LIKE is case-insensitive for ASCII already, and Prisma rejects the
 * `mode` option when the datasource is SQLite, so the filter is built here
 * instead of inline. On PostgreSQL add `mode: 'insensitive'` in this function
 * and nothing else changes.
 */
export function containsInsensitive(value: string): { contains: string } {
  return { contains: value };
}
