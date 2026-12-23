import { z } from 'zod';

export const createApiKeySchema = z.object({
  name: z.string().min(2, 'API key name must be at least 2 characters').max(50),
  // Ten years. Without a ceiling a large number rolled the date past what a
  // Date and SQLite can hold, and the answer was a 500 with the ORM call in it.
  expiresInDays: z
    .number()
    .int()
    .positive()
    .max(3650, 'API key expiry must be at most 3650 days (10 years)')
    .optional(),
});

export type CreateApiKeyInput = z.infer<typeof createApiKeySchema>;
