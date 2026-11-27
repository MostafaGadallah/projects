import { z } from 'zod';

export const createLessonSchema = z.object({
  title: z.string().min(2, 'Lesson title must be at least 2 characters').max(150),
  content: z.string().min(1, 'Lesson content is required'),
  order: z.number().int().min(1, 'Lesson order must be a positive integer').optional(),
});

export const updateLessonSchema = createLessonSchema.partial();

export type CreateLessonInput = z.infer<typeof createLessonSchema>;
export type UpdateLessonInput = z.infer<typeof updateLessonSchema>;
