import { z } from 'zod';

export const createNoteValidationSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  content: z.string().min(1, 'Content is required'),
  courseId: z.string().optional(),
});

export const updateNoteValidationSchema = createNoteValidationSchema.partial();

export type CreateNoteInput = z.infer<typeof createNoteValidationSchema>;
export type UpdateNoteInput = z.infer<typeof updateNoteValidationSchema>;
