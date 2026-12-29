/**
 * True when Prisma refused a write because a unique constraint already held.
 * Callers use it to answer a repeated request the same way the sequential path
 * answers it, instead of the generic constraint error.
 */
export const isUniqueViolation = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && (error as { code?: unknown }).code === 'P2002';
