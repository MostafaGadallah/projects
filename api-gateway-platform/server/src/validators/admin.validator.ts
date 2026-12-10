import { z } from 'zod';

export const updateUserStatusSchema = z.object({
  // The column is a plain string, so anything other than these two values would
  // be stored as-is and silently read as "not suspended".
  status: z.enum(['ACTIVE', 'SUSPENDED'], {
    errorMap: () => ({ message: 'status must be ACTIVE or SUSPENDED' }),
  }),
});

export type UpdateUserStatusInput = z.infer<typeof updateUserStatusSchema>;
