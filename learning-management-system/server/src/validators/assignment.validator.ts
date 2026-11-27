import { z } from 'zod';

export const createAssignmentSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(150),
  description: z.string().min(5, 'Description must be at least 5 characters'),
  maxPoints: z.number().int().min(1, 'Max points must be at least 1').optional().default(100),
  dueDate: z.string().datetime().optional().transform((val) => (val ? new Date(val) : undefined)),
  lessonId: z.string().uuid().optional(),
});

export const updateAssignmentSchema = createAssignmentSchema.partial();

export const submitAssignmentSchema = z.object({
  content: z.string().min(1, 'Submission content cannot be empty'),
});

export const gradeSubmissionSchema = z.object({
  score: z.number().int().min(0, 'Score cannot be negative'),
  feedback: z.string().optional(),
});

export type CreateAssignmentInput = z.infer<typeof createAssignmentSchema>;
export type UpdateAssignmentInput = z.infer<typeof updateAssignmentSchema>;
export type SubmitAssignmentInput = z.infer<typeof submitAssignmentSchema>;
export type GradeSubmissionInput = z.infer<typeof gradeSubmissionSchema>;
