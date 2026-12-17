import { z } from 'zod';

export const createMessageSchema = z.object({
  params: z.object({
    conversationId: z.string().min(1, 'Conversation ID is required'),
  }),
  body: z.object({
    content: z.string().trim().min(1, 'Message content cannot be empty').max(2000, 'Message content is too long'),
  }),
});

/**
 * Page and limit arrive as strings. A value that is not a whole number is a
 * client bug, and letting it through reached Prisma as NaN and answered 500,
 * so it is rejected here and the controller reads the same parsed values.
 */
export const messagePaginationSchema = z.object({
  page: z
    .string()
    .regex(/^\d+$/, 'page must be a whole number')
    .optional()
    .transform((val) => (val ? Math.max(1, parseInt(val, 10)) : 1)),
  limit: z
    .string()
    .regex(/^\d+$/, 'limit must be a whole number')
    .optional()
    .transform((val) => (val ? Math.min(100, Math.max(1, parseInt(val, 10))) : 30)),
});

export const getMessagesSchema = z.object({
  params: z.object({
    conversationId: z.string().min(1, 'Conversation ID is required'),
  }),
  query: messagePaginationSchema,
});
