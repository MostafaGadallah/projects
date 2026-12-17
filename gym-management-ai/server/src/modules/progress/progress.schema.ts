import { z } from 'zod';

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
  .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00.000Z`)), {
    message: 'Date must be a real date',
  });

const wholeNumber = (fallback: number) =>
  z
    .string()
    .regex(/^\d+$/, 'must be a whole number')
    .optional()
    .transform((value) => (value === undefined ? fallback : parseInt(value, 10)));

export const createMeasurementSchema = z
  .object({
    memberId: z.string().uuid('memberId must be a UUID'),
    weightKg: z
      .number()
      .positive('weightKg must be greater than zero')
      .max(500, 'weightKg is not plausible'),
    bodyFatPct: z.number().min(1, 'bodyFatPct must be at least 1').max(70, 'bodyFatPct must be at most 70').optional(),
    waistCm: z.number().positive('waistCm must be greater than zero').max(300, 'waistCm is not plausible').optional(),
    measuredAt: isoDate.optional(),
  })
  .strict();

export const memberIdParamSchema = z.object({
  memberId: z.string().uuid('memberId must be a UUID'),
});

export const listMeasurementsQuerySchema = z
  .object({
    page: wholeNumber(1).pipe(z.number().int().min(1, 'page must be at least 1')),
    limit: wholeNumber(30).pipe(
      z.number().int().min(1, 'limit must be at least 1').max(100, 'limit cannot exceed 100')
    ),
  })
  .strict();

export type CreateMeasurementInput = z.infer<typeof createMeasurementSchema>;
export type ListMeasurementsQuery = z.infer<typeof listMeasurementsQuerySchema>;
