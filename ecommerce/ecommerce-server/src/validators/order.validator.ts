import { z } from 'zod';

export const createOrderSchema = z.object({
  body: z.object({
    shippingAddress: z.string().min(5, 'Shipping address is required'),
    city: z.string().min(2, 'City is required'),
    phone: z.string().min(6, 'Phone number is required'),
    notes: z.string().optional(),
  }),
});

export const updateOrderStatusSchema = z.object({
  body: z.object({
    status: z.enum(
      ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'],
      { errorMap: () => ({ message: 'Invalid order status' }) }
    ),
  }),
});
