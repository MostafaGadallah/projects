import { z } from "zod";
import { ArticleStatus, UserRole } from "../types";

/**
 * Paging off a query string. A value that is not a whole number used to reach
 * Prisma as NaN: the admin user list answered 500 with the ORM message in the
 * body for ?page=-1, and a nonsense value was silently ignored. A typo is a
 * client bug, so it is refused instead.
 */
const wholeNumber = (fallback: number, min: number, max: number) =>
  z
    .string()
    .regex(/^\d+$/, "Must be a whole number")
    .optional()
    .transform((value) => {
      if (value === undefined) return fallback;
      return Math.min(max, Math.max(min, parseInt(value, 10)));
    });

export const adminUserListQuerySchema = z.object({
  page: wholeNumber(1, 1, Number.MAX_SAFE_INTEGER),
  limit: wholeNumber(20, 1, 100),
  role: z.nativeEnum(UserRole).optional(),
  search: z.string().optional(),
});

export const knowledgeListQuerySchema = z.object({
  page: wholeNumber(1, 1, Number.MAX_SAFE_INTEGER),
  limit: wholeNumber(20, 1, 100),
  search: z.string().optional(),
  categoryId: z.string().uuid("Invalid category ID").optional(),
  tag: z.string().optional(),
});

export const adminKnowledgeListQuerySchema = knowledgeListQuerySchema.extend({
  status: z.nativeEnum(ArticleStatus).optional(),
});

export type AdminUserListQuery = z.infer<typeof adminUserListQuerySchema>;
export type KnowledgeListQuery = z.infer<typeof knowledgeListQuerySchema>;
