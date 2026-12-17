import { pageQuerySchema } from './pagination';
import { z } from 'zod';

export const updateProfileSchema = z.object({
  // Strict: a field the endpoint cannot change (username, email) is answered
  // with a 400 instead of being dropped and reported as a successful update.
  body: z
    .object({
      displayName: z.string().min(1).max(50).optional(),
      bio: z.string().max(300, 'Bio cannot exceed 300 characters').nullable().optional(),
      avatarUrl: z.string().url('Avatar URL must be a valid URL').nullable().optional(),
    })
    .strict(),
});

export const searchUserSchema = z.object({
  query: pageQuerySchema.extend({
    q: z.string().min(1, 'Search query cannot be empty'),
  }),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>['body'];
