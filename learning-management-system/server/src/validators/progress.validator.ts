import { z } from 'zod';

export const markProgressSchema = z.object({
  isCompleted: z.boolean({ message: 'isCompleted must be true or false' }),
});

export type MarkProgressInput = z.infer<typeof markProgressSchema>;
