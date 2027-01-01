import { z } from 'zod';

export const createQuestionSchema = z.object({
  questionText: z.string().min(3, 'Question text must be at least 3 characters'),
  options: z.array(z.string().min(1, 'Option text cannot be empty')).min(2, 'At least 2 options are required'),
  correctAnswer: z.string().min(1, 'Correct answer is required'),
  points: z.number().int().min(1, 'Points must be at least 1').optional().default(10),
});

export const createQuizSchema = z.object({
  title: z.string().min(3, 'Quiz title must be at least 3 characters').max(150),
  description: z.string().optional(),
  passingScore: z.number().int().min(0).max(100).optional().default(70),
  lessonId: z.string().uuid().optional(),
  questions: z.array(createQuestionSchema).optional().default([]),
});

// A partial update of the fields the quiz table actually owns. `.partial()` of
// the create schema kept the defaults, so a PUT without questions sent
// `questions: []` to the quiz table and every update answered 500.
export const updateQuizSchema = z.object({
  title: z.string().min(3, 'Quiz title must be at least 3 characters').max(150).optional(),
  description: z.string().optional(),
  passingScore: z.number().int().min(0).max(100).optional(),
  lessonId: z.string().uuid().optional(),
});

export const submitQuizAttemptSchema = z.object({
  answers: z.record(z.string(), z.string()), // questionId -> selectedOption
});

export type CreateQuizInput = z.infer<typeof createQuizSchema>;
export type UpdateQuizInput = z.infer<typeof updateQuizSchema>;
export type CreateQuestionInput = z.infer<typeof createQuestionSchema>;
export type SubmitQuizAttemptInput = z.infer<typeof submitQuizAttemptSchema>;
