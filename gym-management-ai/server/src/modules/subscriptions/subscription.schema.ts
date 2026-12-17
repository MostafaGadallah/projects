import { z } from 'zod';

export const subscriptionStatusValues = [
  'PENDING',
  'ACTIVE',
  'FROZEN',
  'EXPIRED',
  'CANCELLED',
] as const;

/** Statuses that occupy a member: only one of these may be open at a time. */
export const openStatuses = ['PENDING', 'ACTIVE', 'FROZEN'] as const;

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
  .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00.000Z`)), {
    message: 'Date must be a real date',
  });

export const createSubscriptionSchema = z
  .object({
    memberId: z.string().uuid('memberId must be a UUID'),
    planId: z.string().uuid('planId must be a UUID'),
    startDate: isoDate.optional(),
  })
  .strict();

export const freezeSubscriptionSchema = z
  .object({
    frozenUntil: isoDate,
  })
  .strict();

export const subscriptionIdParamSchema = z.object({
  id: z.string().uuid('Subscription id must be a UUID'),
});

const wholeNumber = (fallback: number) =>
  z
    .string()
    .regex(/^\d+$/, 'must be a whole number')
    .optional()
    .transform((value) => (value === undefined ? fallback : parseInt(value, 10)));

export const listSubscriptionsQuerySchema = z
  .object({
    page: wholeNumber(1).pipe(z.number().int().min(1, 'page must be at least 1')),
    limit: wholeNumber(20).pipe(
      z.number().int().min(1, 'limit must be at least 1').max(100, 'limit cannot exceed 100')
    ),
    status: z.enum(subscriptionStatusValues).optional(),
    memberId: z.string().uuid('memberId must be a UUID').optional(),
  })
  .strict();

export type CreateSubscriptionInput = z.infer<typeof createSubscriptionSchema>;
export type FreezeSubscriptionInput = z.infer<typeof freezeSubscriptionSchema>;
export type ListSubscriptionsQuery = z.infer<typeof listSubscriptionsQuerySchema>;
