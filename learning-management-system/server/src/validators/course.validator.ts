import { z } from 'zod';

// The course fields with no defaults in them, so a partial update built from
// this carries only what the request sent. `.partial()` of the create schema
// kept its `isPublished: false` default: editing a published course's title
// took the course out of the catalogue for every student.
const courseFields = z.object({
  title: z.string().min(3, 'Course title must be at least 3 characters').max(150),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  categoryId: z.string().uuid('Invalid category ID'),
  isPublished: z.boolean(),
});

export const createCourseSchema = courseFields.extend({
  isPublished: z.boolean().optional().default(false),
});

export const updateCourseSchema = courseFields.partial();

// The public course listing took page and limit as text and turned a typo into
// NaN: ?page=abc reached Prisma as a NaN offset and answered 500 instead of
// saying what was wrong.
export const courseQuerySchema = z.object({
  page: z
    .string()
    .regex(/^\d+$/, 'page must be a whole number')
    .optional()
    .transform((val) => (val ? Math.max(1, parseInt(val, 10)) : 1)),
  limit: z
    .string()
    .regex(/^\d+$/, 'limit must be a whole number')
    .optional()
    .transform((val) => (val ? Math.min(50, Math.max(1, parseInt(val, 10))) : 10)),
  search: z.string().optional(),
  categoryId: z.string().optional(),
  isPublished: z.string().optional().transform((val) => (val === 'true' ? true : val === 'false' ? false : undefined)),
});

export type CreateCourseInput = z.infer<typeof createCourseSchema>;
export type UpdateCourseInput = z.infer<typeof updateCourseSchema>;
export type CourseQueryInput = z.infer<typeof courseQuerySchema>;
