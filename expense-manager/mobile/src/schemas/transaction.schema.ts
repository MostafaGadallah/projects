import { z } from 'zod';

export const transactionSchema = z.object({
  amount: z
    .string()
    .min(1, { message: 'Amount is required' })
    .refine((val) => !isNaN(Number(val)) && Number(val) > 0, {
      message: 'Amount must be a positive number greater than 0',
    })
    .refine((val) => /^\d+(\.\d{1,2})?$/.test(val), {
      message: 'Amount can have at most 2 decimal places',
    }),
  categoryId: z
    .string()
    .min(1, { message: 'Please select a category' }),
  date: z
    .string()
    .min(1, { message: 'Date is required' })
    .refine((val) => !isNaN(Date.parse(val)), {
      message: 'Must be a valid date',
    }),
  note: z
    .string()
    .max(200, { message: 'Note must be 200 characters or less' })
    .optional(),
});

export type TransactionSchemaInput = z.infer<typeof transactionSchema>;
