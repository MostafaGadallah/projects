import { z } from 'zod';
import { validateUrlSsrf } from '../utils/ssrfValidator';
import { canonicalEndpointUrl } from '../utils/url';

const endpointFields = {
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
    .min(5, 'Interval must be at least 5 seconds'),
  isActive: z.boolean(),
};

export const createEndpointSchema = z
  .object({
    name: endpointFields.name,
    url: endpointFields.url,
    interval: endpointFields.interval.default(60),
    isActive: endpointFields.isActive.optional().default(true),
  })
  .strict();

// A PATCH carries only the fields it means to change. Building it from the
// create schema with `.partial()` kept the create defaults, so the fields the
// request left out arrived filled in: renaming a paused endpoint switched it
// back on, and changing its URL quietly put its interval back to 60 seconds.
export const updateEndpointSchema = z
  .object({
    name: endpointFields.name.optional(),
    url: endpointFields.url.optional(),
    interval: endpointFields.interval.optional(),
    isActive: endpointFields.isActive.optional(),
  })
  .strict();

export type CreateEndpointInput = z.infer<typeof createEndpointSchema>;
export type UpdateEndpointInput = z.infer<typeof updateEndpointSchema>;
