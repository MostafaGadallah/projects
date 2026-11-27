import { z } from 'zod';

export const analyticsQuerySchema = z.object({
  range: z.enum(['24h', '7d', '30d', 'all']).default('24h'),
});

export type AnalyticsQueryInput = z.infer<typeof analyticsQuerySchema>;
