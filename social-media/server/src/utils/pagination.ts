/**
 * Page numbers arrive as text. `parseInt` turns a typo into NaN, which reached
 * Prisma as `skip: NaN` and answered 500, so every listing reads its paging
 * through here instead.
 */
const toPositiveInt = (value: unknown, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 1 ? Math.trunc(parsed) : fallback;
};

export const MAX_PAGE_SIZE = 50;

export function readPagination(query: Record<string, unknown>): { page: number; limit: number } {
  const page = toPositiveInt(query.page, 1);
  const limit = Math.min(MAX_PAGE_SIZE, toPositiveInt(query.limit, 10));
  return { page, limit };
}
