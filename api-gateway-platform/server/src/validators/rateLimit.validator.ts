import { z } from 'zod';

export const updateRateLimitPolicySchema = z.object({
  requestsPerWindow: z.number().int().min(1, 'Requests per window must be at least 1').max(100000),
  windowSeconds: z.number().int().min(1, 'Window seconds must be at least 1').max(86400),
  enabled: z.boolean().optional(),
});

export type UpdateRateLimitPolicyInput = z.infer<typeof updateRateLimitPolicySchema>;
