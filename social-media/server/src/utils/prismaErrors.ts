/**
 * True when Prisma refused a write because a unique constraint already held.
 * Callers use it to answer a repeated request as already done instead of
 * failing on the second one.
 */
export const isUniqueViolation = (error: unknown): boolean => {
  return typeof error === 'object' && error !== null && (error as { code?: unknown }).code === 'P2002';
};
