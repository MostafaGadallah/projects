import { z } from 'zod';
import { Role } from '../domain/enums';

// The admin listing read page, limit and role straight off the query string:
// ?page=abc reached Prisma as NaN and answered 500, and ?role=BANANA answered an
// empty list as if no user matched.
export const adminUserQuerySchema = z.object({
  page: z
    .string()
    .regex(/^\d+$/, 'page must be a whole number')
    .optional()
    .transform((value) => (value ? Math.max(1, parseInt(value, 10)) : 1)),
  limit: z
    .string()
    .regex(/^\d+$/, 'limit must be a whole number')
    .optional()
    .transform((value) => (value ? Math.min(100, Math.max(1, parseInt(value, 10))) : 10)),
  search: z.string().optional(),
  role: z.nativeEnum(Role).optional(),
});

export type AdminUserQuery = z.infer<typeof adminUserQuerySchema>;
