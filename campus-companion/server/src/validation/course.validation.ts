import { z } from 'zod';

export const createCourseValidationSchema = z.object({
  code: z.string().min(2, 'Course code must be at least 2 characters'),
  title: z.string().min(2, 'Title must be at least 2 characters'),
  description: z.string().optional(),
  instructor: z.string().optional(),
  location: z.string().optional(),
  color: z.string().optional(),
  credits: z.number().int().min(0).max(12).optional(),
});

export const updateCourseValidationSchema = createCourseValidationSchema.partial();

export type CreateCourseInput = z.infer<typeof createCourseValidationSchema>;
export type UpdateCourseInput = z.infer<typeof updateCourseValidationSchema>;
