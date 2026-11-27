import { z } from 'zod';

export const createConversationSchema = z.object({
  body: z.object({
    recipientUserId: z.string().min(1, 'Recipient user ID is required'),
  }),
});

export const getConversationParamsSchema = z.object({
  params: z.object({
    id: z.string().min(1, 'Conversation ID is required'),
  }),
});
