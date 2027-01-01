import { z } from 'zod';
import { validateUrlSsrf } from '../utils/ssrfValidator';
import { canonicalEndpointUrl } from '../utils/url';
import { env } from '../config/env';

export const createEndpointSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100, 'Name must be 100 characters or less'),
  url: z
    .string()
    .trim()
    .url('URL must be a valid URL')
    .transform(canonicalEndpointUrl)
    .refine(
      (val) => {
        const allowPrivate = process.env.ALLOW_PRIVATE_IPS === 'true';
        const ssrfResult = validateUrlSsrf(val, allowPrivate);
        return ssrfResult.isValid;
      },
      {
        message: 'Invalid URL or target hostname is disallowed for security (SSRF protection)',
      }
    ),
  interval: z
    .number()
    .int('Interval must be an integer')
    .min(5, 'Interval must be at least 5 seconds')
    .default(60),
  isActive: z.boolean().optional().default(true),
}).strict();

export const updateEndpointSchema = createEndpointSchema.partial().strict();

export type CreateEndpointInput = z.infer<typeof createEndpointSchema>;
export type UpdateEndpointInput = z.infer<typeof updateEndpointSchema>;
