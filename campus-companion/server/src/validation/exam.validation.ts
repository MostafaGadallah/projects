import { z } from 'zod';

export const createExamValidationSchema = z.object({
  courseId: z.string().min(1, 'Course ID is required'),
  title: z.string().min(2, 'Title must be at least 2 characters'),
  description: z.string().optional(),
  examDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid exam date format',
  }),
  location: z.string().optional(),
  durationMinutes: z.number().int().min(5).max(600).optional(),
});

export const updateExamValidationSchema = createExamValidationSchema.partial();

export type CreateExamInput = z.infer<typeof createExamValidationSchema>;
export type UpdateExamInput = z.infer<typeof updateExamValidationSchema>;
