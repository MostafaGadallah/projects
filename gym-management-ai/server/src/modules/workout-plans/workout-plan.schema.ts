import { z } from 'zod';

export const workoutGoals = ['STRENGTH', 'WEIGHT_LOSS', 'ENDURANCE'] as const;
export const workoutPlanStatuses = ['DRAFT', 'APPROVED', 'ACTIVE', 'COMPLETED'] as const;

const wholeNumber = (fallback: number) =>
  z
    .string()
    .regex(/^\d+$/, 'must be a whole number')
    .optional()
    .transform((value) => (value === undefined ? fallback : parseInt(value, 10)));

export const generatePlanSchema = z
  .object({
    memberId: z.string().uuid('memberId must be a UUID'),
    goal: z.enum(workoutGoals),
    daysPerWeek: z
      .number()
      .int('daysPerWeek must be a whole number')
      .min(2, 'A plan needs at least 2 days')
      .max(6, 'A plan cannot have more than 6 days'),
  })
  .strict();

export const planIdParamSchema = z.object({
  id: z.string().uuid('Plan id must be a UUID'),
});

export const listPlansQuerySchema = z
  .object({
    page: wholeNumber(1).pipe(z.number().int().min(1, 'page must be at least 1')),
    limit: wholeNumber(20).pipe(
      z.number().int().min(1, 'limit must be at least 1').max(100, 'limit cannot exceed 100')
    ),
    memberId: z.string().uuid('memberId must be a UUID').optional(),
    status: z.enum(workoutPlanStatuses).optional(),
  })
  .strict();

export type GeneratePlanInput = z.infer<typeof generatePlanSchema>;
export type ListPlansQuery = z.infer<typeof listPlansQuerySchema>;
