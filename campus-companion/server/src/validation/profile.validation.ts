import { z } from 'zod';

export const updateProfileValidationSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').optional(),
  university: z.string().optional(),
  major: z.string().optional(),
  yearOfStudy: z.number().int().min(1).max(7).optional(),
  avatarUrl: z.string().url('Invalid URL format').optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileValidationSchema>;
