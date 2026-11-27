import { z } from 'zod';

export const createPostSchema = z.object({
  body: z.object({
    content: z
      .string()
      .min(1, 'Post content cannot be empty')
      .max(1000, 'Post content cannot exceed 1000 characters'),
    imageUrl: z.string().url('Image URL must be a valid URL').nullable().optional(),
  }),
});

export const updatePostSchema = z.object({
  body: z.object({
    content: z
      .string()
      .min(1, 'Post content cannot be empty')
      .max(1000, 'Post content cannot exceed 1000 characters')
      .optional(),
    imageUrl: z.string().url('Image URL must be a valid URL').nullable().optional(),
  }),
});

export const paginationQuerySchema = z.object({
  query: z.object({
    page: z.string().optional().transform((val) => (val ? Math.max(1, parseInt(val, 10)) : 1)),
    limit: z
      .string()
      .optional()
      .transform((val) => (val ? Math.min(50, Math.max(1, parseInt(val, 10))) : 10)),
  }),
});

export type CreatePostInput = z.infer<typeof createPostSchema>['body'];
export type UpdatePostInput = z.infer<typeof updatePostSchema>['body'];
