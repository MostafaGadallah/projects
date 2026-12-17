import { z } from 'zod';

export const deliveryStatusEnum = z.enum([
  'PENDING',
  'CONFIRMED',
  'ASSIGNED',
  'PICKED_UP',
  'IN_TRANSIT',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
  'FAILED',
]);

export const driverAvailabilityEnum = z.enum(['AVAILABLE', 'BUSY', 'OFFLINE']);

export const createDeliverySchema = z.object({
  pickupAddressText: z.string().min(3, 'Pickup address is required'),
  deliveryAddressText: z.string().min(3, 'Delivery address is required'),
  recipientName: z.string().min(2, 'Recipient name is required'),
  recipientPhone: z.string().min(5, 'Recipient phone is required'),
  packageDescription: z.string().min(2, 'Package description is required'),
  packageWeight: z.number().positive().optional(),
  deliveryFee: z.number().nonnegative().optional().default(15.0),
  pickupAddressId: z.string().uuid().optional(),
  deliveryAddressId: z.string().uuid().optional(),
  estimatedDeliveryTime: z.string().datetime().optional(),
});

export const updateDeliveryStatusSchema = z.object({
  status: deliveryStatusEnum,
  note: z.string().optional(),
});

export const assignDriverSchema = z.object({
  driverId: z.string().min(1, 'Driver ID is required'),
  note: z.string().optional(),
});

export const updateTrackingSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  status: deliveryStatusEnum.optional(),
  note: z.string().optional(),
});

export const updateDriverStatusSchema = z
  .object({
    availabilityStatus: driverAvailabilityEnum.optional(),
    vehicleType: z.string().optional(),
    vehiclePlate: z.string().optional(),
    active: z.boolean().optional(),
  })
  // Strict: a field this endpoint does not own (say `status`) used to be
  // dropped and answered 200, so the caller thought it had been applied.
  .strict();

// The listing took `status` off the query string unchecked, so a typo answered
// an empty list as if no delivery matched instead of saying the filter is wrong.
export const deliveryListQuerySchema = z.object({
  status: deliveryStatusEnum.optional(),
  page: z.string().regex(/^\d+$/, 'page must be a whole number').optional(),
  limit: z.string().regex(/^\d+$/, 'limit must be a whole number').optional(),
});

export type CreateDeliveryInput = z.infer<typeof createDeliverySchema>;
export type UpdateDeliveryStatusInput = z.infer<typeof updateDeliveryStatusSchema>;
export type AssignDriverInput = z.infer<typeof assignDriverSchema>;
export type UpdateTrackingInput = z.infer<typeof updateTrackingSchema>;
export type UpdateDriverStatusInput = z.infer<typeof updateDriverStatusSchema>;
