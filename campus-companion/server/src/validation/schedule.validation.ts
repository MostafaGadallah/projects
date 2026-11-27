import { z } from 'zod';

export const createScheduleEventValidationSchema = z.object({
  courseId: z.string().optional(),
  title: z.string().min(2, 'Title must be at least 2 characters'),
  dayOfWeek: z.number().int().min(0).max(6), // 0 = Sunday, 1 = Monday, etc.
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Invalid start time format (HH:mm)'),
  endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Invalid end time format (HH:mm)'),
  location: z.string().optional(),
});

export const updateScheduleEventValidationSchema = createScheduleEventValidationSchema.partial();

export type CreateScheduleEventInput = z.infer<typeof createScheduleEventValidationSchema>;
export type UpdateScheduleEventInput = z.infer<typeof updateScheduleEventValidationSchema>;
