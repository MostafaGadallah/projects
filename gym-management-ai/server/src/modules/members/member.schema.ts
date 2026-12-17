import { z } from 'zod';

export const memberStatusValues = ['ACTIVE', 'PAUSED', 'CANCELLED'] as const;

const fullName = z
  .string()
  .trim()
  .min(2, 'Full name must be at least 2 characters')
  .max(120, 'Full name must be 120 characters or less');

const email = z.string().trim().toLowerCase().email('A valid email address is required');

const phone = z
  .string()
  .trim()
  .min(5, 'Phone must be at least 5 characters')
  .max(30, 'Phone must be 30 characters or less');

/** Page and limit arrive as strings; a non-numeric value is a client bug. */
const wholeNumber = (fallback: number) =>
  z
    .string()
    .regex(/^\d+$/, 'must be a whole number')
    .optional()
    .transform((value) => (value === undefined ? fallback : parseInt(value, 10)));

export const createMemberSchema = z
  .object({
    fullName,
    email,
    phone: phone.optional(),
    planId: z.string().uuid('planId must be a UUID').nullish(),
    status: z.enum(memberStatusValues).default('ACTIVE'),
  })
  .strict();

export const updateMemberSchema = z
  .object({
    fullName: fullName.optional(),
    email: email.optional(),
    phone: phone.nullish(),
    planId: z.string().uuid('planId must be a UUID').nullish(),
    status: z.enum(memberStatusValues).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Send at least one field to update',
  });

export const memberIdParamSchema = z.object({
  id: z.string().uuid('Member id must be a UUID'),
});

export const listMembersQuerySchema = z
  .object({
    page: wholeNumber(1).pipe(z.number().int().min(1, 'page must be at least 1')),
    limit: wholeNumber(20).pipe(
      z.number().int().min(1, 'limit must be at least 1').max(100, 'limit cannot exceed 100')
    ),
    status: z.enum(memberStatusValues).optional(),
    planId: z.string().uuid('planId must be a UUID').optional(),
    search: z.string().trim().min(1).max(120).optional(),
  })
  .strict();

export type CreateMemberInput = z.infer<typeof createMemberSchema>;
export type UpdateMemberInput = z.infer<typeof updateMemberSchema>;
export type ListMembersQuery = z.infer<typeof listMembersQuerySchema>;
