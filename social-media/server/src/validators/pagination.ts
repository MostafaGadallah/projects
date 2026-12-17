import { z } from 'zod';
import { MAX_PAGE_SIZE } from '../utils/pagination';

// A page number that is not a number is a client mistake: answer it instead of
// letting NaN reach the database.
const numericString = (message: string) =>
  z.string().regex(/^\d+$/, message).optional();

export const pageQuerySchema = z.object({
  page: numericString('page must be a whole number'),
  limit: numericString('limit must be a whole number'),
});

export type PageQuery = z.infer<typeof pageQuerySchema>;
export const PAGE_SIZE_LIMIT = MAX_PAGE_SIZE;
