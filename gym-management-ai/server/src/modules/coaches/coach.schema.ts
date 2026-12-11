import { z } from 'zod';

const wholeNumber = (fallback: number) =>
  z
    .string()
    .regex(/^\d+$/, 'must be a whole number')
    .optional()
    .transform((value) => (value === undefined ? fallback : parseInt(value, 10)));

export const assignCoachSchema = z
  .object({
    coachId: z.string().uuid('coachId must be a UUID'),
    memberId: z.string().uuid('memberId must be a UUID'),
  })
  .strict();

export const assignmentIdParamSchema = z.object({
  id: z.string().uuid('Assignment id must be a UUID'),
});

export const listAssignmentsQuerySchema = z
  .object({
    page: wholeNumber(1).pipe(z.number().int().min(1, 'page must be at least 1')),
    limit: wholeNumber(20).pipe(
      z.number().int().min(1, 'limit must be at least 1').max(100, 'limit cannot exceed 100')
    ),
    coachId: z.string().uuid('coachId must be a UUID').optional(),
    memberId: z.string().uuid('memberId must be a UUID').optional(),
    active: z.enum(['true', 'false']).optional(),
  })
  .strict();

export type AssignCoachInput = z.infer<typeof assignCoachSchema>;
export type ListAssignmentsQuery = z.infer<typeof listAssignmentsQuerySchema>;
