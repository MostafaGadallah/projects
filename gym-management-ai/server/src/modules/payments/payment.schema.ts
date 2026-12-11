import { z } from 'zod';

export const paymentMethods = ['CASH', 'CARD', 'TRANSFER'] as const;
export const paymentStatuses = ['PAID', 'REFUNDED'] as const;

const wholeNumber = (fallback: number) =>
  z
    .string()
    .regex(/^\d+$/, 'must be a whole number')
    .optional()
    .transform((value) => (value === undefined ? fallback : parseInt(value, 10)));

export const createPaymentSchema = z
  .object({
    subscriptionId: z.string().uuid('subscriptionId must be a UUID'),
    // Money in cents, a whole number, so no rounding is ever lost on the way in.
    amountCents: z
      .number()
      .int('amountCents must be a whole number of cents')
      .positive('amountCents must be greater than zero')
      .max(100_000_000, 'amountCents is too large'),
    method: z.enum(paymentMethods).default('CASH'),
  })
  .strict();

export const paymentIdParamSchema = z.object({
  id: z.string().uuid('Payment id must be a UUID'),
});

export const listPaymentsQuerySchema = z
  .object({
    page: wholeNumber(1).pipe(z.number().int().min(1, 'page must be at least 1')),
    limit: wholeNumber(20).pipe(
      z.number().int().min(1, 'limit must be at least 1').max(100, 'limit cannot exceed 100')
    ),
    subscriptionId: z.string().uuid('subscriptionId must be a UUID').optional(),
    status: z.enum(paymentStatuses).optional(),
  })
  .strict();

export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
export type ListPaymentsQuery = z.infer<typeof listPaymentsQuerySchema>;
