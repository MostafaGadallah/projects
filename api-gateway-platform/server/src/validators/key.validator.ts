import { z } from 'zod';

export const createApiKeySchema = z.object({
  name: z.string().min(2, 'API key name must be at least 2 characters').max(50),
  expiresInDays: z.number().int().positive().optional(),
});

export type CreateApiKeyInput = z.infer<typeof createApiKeySchema>;
