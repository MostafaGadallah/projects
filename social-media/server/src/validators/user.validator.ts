import { z } from 'zod';

export const updateProfileSchema = z.object({
  body: z.object({
    displayName: z.string().min(1).max(50).optional(),
    bio: z.string().max(300, 'Bio cannot exceed 300 characters').nullable().optional(),
    avatarUrl: z.string().url('Avatar URL must be a valid URL').nullable().optional(),
  }),
});

export const searchUserSchema = z.object({
  query: z.object({
    q: z.string().min(1, 'Search query cannot be empty'),
    page: z.string().optional().transform((val) => (val ? Math.max(1, parseInt(val, 10)) : 1)),
    limit: z
      .string()
      .optional()
      .transform((val) => (val ? Math.min(50, Math.max(1, parseInt(val, 10))) : 10)),
  }),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>['body'];
