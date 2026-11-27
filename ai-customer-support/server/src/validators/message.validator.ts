import { z } from "zod";

export const createMessageSchema = z.object({
  content: z.string().min(1, "Message content cannot be empty").max(10000),
});

export const createInternalNoteSchema = z.object({
  content: z.string().min(1, "Internal note content cannot be empty").max(10000),
});

export type CreateMessageInput = z.infer<typeof createMessageSchema>;
export type CreateInternalNoteInput = z.infer<typeof createInternalNoteSchema>;
