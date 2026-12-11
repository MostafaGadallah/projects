import { pageQuerySchema } from './pagination';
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
  query: pageQuerySchema,
});

export type CreatePostInput = z.infer<typeof createPostSchema>['body'];
export type UpdatePostInput = z.infer<typeof updatePostSchema>['body'];
