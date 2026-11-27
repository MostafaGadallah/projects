import { z } from "zod";
import { TicketPriority, TicketStatus } from "../types";

export const createTicketSchema = z.object({
  subject: z.string().min(5, "Subject must be at least 5 characters").max(200),
  description: z.string().min(10, "Description must be at least 10 characters"),
  categoryId: z.string().uuid("Invalid category ID"),
  priority: z.nativeEnum(TicketPriority).optional().default(TicketPriority.MEDIUM),
});

export const updateTicketSchema = z.object({
  subject: z.string().min(5).max(200).optional(),
  description: z.string().min(10).optional(),
  categoryId: z.string().uuid().optional(),
  priority: z.nativeEnum(TicketPriority).optional(),
  status: z.nativeEnum(TicketStatus).optional(),
  assignedAgentId: z.string().uuid().nullable().optional(),
});

export const updateTicketStatusSchema = z.object({
  status: z.nativeEnum(TicketStatus),
  reason: z.string().optional(),
});

export const assignTicketSchema = z.object({
  agentId: z.string().uuid("Invalid agent ID"),
});

export const escalateTicketSchema = z.object({
  reason: z.string().min(5, "Escalation reason must be specified"),
});

export type CreateTicketInput = z.infer<typeof createTicketSchema>;
export type UpdateTicketInput = z.infer<typeof updateTicketSchema>;
export type UpdateTicketStatusInput = z.infer<typeof updateTicketStatusSchema>;
export type AssignTicketInput = z.infer<typeof assignTicketSchema>;
export type EscalateTicketInput = z.infer<typeof escalateTicketSchema>;
