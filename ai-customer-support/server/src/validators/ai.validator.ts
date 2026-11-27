import { z } from "zod";

export const aiChatSchema = z.object({
  message: z.string().min(1, "Message cannot be empty").max(4000),
  conversationId: z.string().uuid().optional(),
  ticketId: z.string().uuid().optional(),
});

export type AIChatInput = z.infer<typeof aiChatSchema>;
