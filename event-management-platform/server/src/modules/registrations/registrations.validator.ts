import { z } from 'zod';

export const registerForEventSchema = z.object({
  eventId: z.string().uuid('Invalid event ID'),
});

export const cancelRegistrationSchema = z.object({
  registrationId: z.string().uuid('Invalid registration ID').optional(),
});

export type RegisterForEventInput = z.infer<typeof registerForEventSchema>;
