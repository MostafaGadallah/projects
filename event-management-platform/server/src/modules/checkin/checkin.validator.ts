import { z } from 'zod';

export const checkInSchema = z.object({
  ticketCode: z.string().min(1, 'Ticket code is required').trim(),
});

export type CheckInInput = z.infer<typeof checkInSchema>;
