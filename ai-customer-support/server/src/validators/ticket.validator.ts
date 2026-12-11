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

// The listing took its paging and sort straight off the query string, so a
// typo like ?sortBy=banana reached Prisma and answered 500 with the ORM message.
const wholeNumber = (fallback: number, min: number, max: number) =>
  z
    .string()
    .regex(/^\d+$/, "Must be a whole number")
    .optional()
    .transform((value) => {
      if (value === undefined) return fallback;
      return Math.min(max, Math.max(min, parseInt(value, 10)));
    });

export const ticketListQuerySchema = z.object({
  page: wholeNumber(1, 1, Number.MAX_SAFE_INTEGER),
  limit: wholeNumber(20, 1, 100),
  search: z.string().optional(),
  status: z.nativeEnum(TicketStatus).optional(),
  priority: z.nativeEnum(TicketPriority).optional(),
  categoryId: z.string().uuid("Invalid category ID").optional(),
  assignedAgentId: z.string().optional(),
  sortBy: z.enum(["createdAt", "updatedAt", "priority", "status", "ticketNumber"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
});

export type TicketListQuery = z.infer<typeof ticketListQuerySchema>;
export type CreateTicketInput = z.infer<typeof createTicketSchema>;
export type UpdateTicketInput = z.infer<typeof updateTicketSchema>;
export type UpdateTicketStatusInput = z.infer<typeof updateTicketStatusSchema>;
export type AssignTicketInput = z.infer<typeof assignTicketSchema>;
export type EscalateTicketInput = z.infer<typeof escalateTicketSchema>;
