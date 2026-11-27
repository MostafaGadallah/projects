import { z } from 'zod';

export const createAssignmentValidationSchema = z.object({
  courseId: z.string().min(1, 'Course ID is required'),
  title: z.string().min(2, 'Title must be at least 2 characters'),
  description: z.string().optional(),
  dueDate: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid due date format',
  }),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  isCompleted: z.boolean().optional(),
});

export const updateAssignmentValidationSchema = createAssignmentValidationSchema.partial();

export type CreateAssignmentInput = z.infer<typeof createAssignmentValidationSchema>;
export type UpdateAssignmentInput = z.infer<typeof updateAssignmentValidationSchema>;
