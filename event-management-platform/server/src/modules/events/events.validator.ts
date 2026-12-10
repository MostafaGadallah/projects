import { z } from 'zod';

export const createEventBaseSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').trim(),
  description: z.string().min(10, 'Description must be at least 10 characters').trim(),
  location: z.string().min(3, 'Location is required').trim(),
  startDate: z.string().datetime({ message: 'Invalid start date ISO string' }),
  endDate: z.string().datetime({ message: 'Invalid end date ISO string' }),
  capacity: z.number().int().positive('Capacity must be a positive integer'),
  categoryId: z.string().uuid('Invalid category ID'),
});

export const createEventSchema = createEventBaseSchema.refine(
  (data) => new Date(data.endDate) > new Date(data.startDate),
  {
    message: 'End date must be after start date',
    path: ['endDate'],
  }
);

export const updateEventSchema = createEventBaseSchema.partial();

// A non-numeric page or limit used to become NaN and reach Prisma as `take:
// NaN`, and an unparseable date reached Prisma as an invalid Date, so both
// answered 500. The shapes are checked here and the numbers are clamped.
const clampedInt = (min: number, max: number, fallback: number) =>
  z
    .string()
    .regex(/^-?\d+$/, 'Must be a whole number')
    .transform((val) => parseInt(val, 10))
    .transform((val) => Math.min(max, Math.max(min, val)))
    .optional()
    .transform((val) => val ?? fallback);

const isoDate = z.string().refine((val) => !isNaN(Date.parse(val)), 'Must be a valid date');

export const queryEventsSchema = z.object({
  page: clampedInt(1, Number.MAX_SAFE_INTEGER, 1),
  limit: clampedInt(1, 100, 10),
  search: z.string().optional(),
  categoryId: z.string().optional(),
  startDate: isoDate.optional(),
  endDate: isoDate.optional(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type QueryEventsInput = z.infer<typeof queryEventsSchema>;
