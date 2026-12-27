import { z } from 'zod';

const scheduleEventFields = z.object({
  courseId: z.string().optional(),
  title: z.string().min(2, 'Title must be at least 2 characters'),
  dayOfWeek: z.number().int().min(0).max(6), // 0 = Sunday, 1 = Monday, etc.
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Invalid start time format (HH:mm)'),
  endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Invalid end time format (HH:mm)'),
  location: z.string().optional(),
});

// "HH:mm" sorts as a string, so a plain comparison is enough. An event that
// ends before it starts (or ends the moment it starts) is not a timetable.
export const createScheduleEventValidationSchema = scheduleEventFields.refine(
  (value) => value.endTime > value.startTime,
  { message: 'End time must be after the start time', path: ['endTime'] }
);

// A partial update carries one end of the window, so its check runs in the
// service against the end the event already has.
export const updateScheduleEventValidationSchema = scheduleEventFields.partial();

export type CreateScheduleEventInput = z.infer<typeof createScheduleEventValidationSchema>;
export type UpdateScheduleEventInput = z.infer<typeof updateScheduleEventValidationSchema>;

// The list read dayOfWeek off the query string with parseInt, so a word or an
// empty value reached the database as NaN and answered 500, while 9, -1 and
// 1.5 were quietly filtered as something else. The filter is a whole number
// from 0 to 6 or it is not a filter.
export const scheduleQueryValidationSchema = z.object({
  dayOfWeek: z
    .string()
    .regex(/^[0-6]$/, 'dayOfWeek must be a whole number from 0 to 6')
    .optional()
    .transform((value) => (value === undefined ? undefined : Number(value))),
});

export type ScheduleQueryInput = z.infer<typeof scheduleQueryValidationSchema>;
