import { z } from 'zod';

export const validateTicketSchema = z.object({
  ticketCode: z.string().min(1, 'Ticket code is required').trim(),
  eventId: z.string().uuid('Invalid event ID').optional(),
});

export type ValidateTicketInput = z.infer<typeof validateTicketSchema>;
