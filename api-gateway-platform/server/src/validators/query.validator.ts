import { z } from 'zod';

export const logQuerySchema = z.object({
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  status: z.coerce.number().int().optional(),
  method: z.string().optional(),
  apiKeyId: z.string().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(50),
});

export type LogQueryInput = z.infer<typeof logQuerySchema>;
