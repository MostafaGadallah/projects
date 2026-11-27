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

export const queryEventsSchema = z.object({
  page: z.string().optional().transform((val) => (val ? Math.max(1, parseInt(val, 10)) : 1)),
  limit: z.string().optional().transform((val) => (val ? Math.min(100, Math.max(1, parseInt(val, 10))) : 10)),
  search: z.string().optional(),
  categoryId: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type QueryEventsInput = z.infer<typeof queryEventsSchema>;
