import { prisma } from '../config/database';
import { runInQueue } from '../utils/queue';
import { generateTrackingNumber } from '../utils/tracking';
import { CreateDeliveryInput, UpdateDeliveryStatusInput } from '../validators/delivery.validator';
import { NotFoundError, BadRequestError, ForbiddenError } from '../utils/errors';
import { UserPayload } from '../types';

export const VALID_TRANSITIONS: Record<string, string[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['ASSIGNED', 'CANCELLED'],
  ASSIGNED: ['PICKED_UP', 'CANCELLED'],
  PICKED_UP: ['IN_TRANSIT', 'FAILED'],
  IN_TRANSIT: ['OUT_FOR_DELIVERY', 'FAILED'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'FAILED'],
  DELIVERED: [],
  CANCELLED: [],
  FAILED: [],
};

export class DeliveryService {
  static async createDelivery(customerId: string, input: CreateDeliveryInput) {
    let trackingNumber = generateTrackingNumber();
    let isUnique = false;
    let attempts = 0;

    while (!isUnique && attempts < 5) {
      const existing = await prisma.delivery.findUnique({
        where: { trackingNumber },
      });
      if (!existing) {
        isUnique = true;
      } else {
        trackingNumber = generateTrackingNumber();
        attempts++;
      }
    }

    if (!isUnique) {
      throw new BadRequestError('Failed to generate a unique tracking number. Please retry.');
    }

    return await prisma.$transaction(async (tx) => {
      const delivery = await tx.delivery.create({
        data: {
          trackingNumber,
          customerId,
          pickupAddressId: input.pickupAddressId || null,
          deliveryAddressId: input.deliveryAddressId || null,
          pickupAddressText: input.pickupAddressText,
          deliveryAddressText: input.deliveryAddressText,
          recipientName: input.recipientName,
          recipientPhone: input.recipientPhone,
          packageDescription: input.packageDescription,
          packageWeight: input.packageWeight || null,
          // A fee of 0 is a real answer (a free delivery), so only an absent
          // one falls back to the default.
          deliveryFee: input.deliveryFee ?? 15.0,
          status: 'PENDING',
          estimatedDeliveryTime: input.estimatedDeliveryTime ? new Date(input.estimatedDeliveryTime) : null,
        },
        include: {
          customer: {
            select: { id: true, name: true, email: true, phone: true },
          },
        },
      });

      await tx.deliveryStatusHistory.create({
        data: {
          deliveryId: delivery.id,
          previousStatus: null,
          newStatus: 'PENDING',
          changedById: customerId,
          note: 'Delivery request created',
        },
      });

      await tx.activityLog.create({
        data: {
          userId: customerId,
          action: 'DELIVERY_CREATED',
          details: `Created delivery ${delivery.trackingNumber}`,
        },
      });

      return delivery;
    });
  }

  static async getCustomerDeliveries(
    customerId: string,
    options: { status?: string; page?: number; limit?: number } = {}
  ) {
    const page = Math.max(1, options.page || 1);
    const limit = Math.min(100, Math.max(1, options.limit || 10));
    const skip = (page - 1) * limit;

    const where: any = { customerId };
    if (options.status) {
      where.status = options.status;
    }

    const [deliveries, total] = await Promise.all([
      prisma.delivery.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          driver: {
            select: { id: true, name: true, phone: true },
          },
          trackingEvents: {
            take: 1,
            orderBy: { recordedAt: 'desc' },
          },
        },
      }),
      prisma.delivery.count({ where }),
    ]);

    return {
      deliveries,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async getDeliveryById(deliveryId: string, currentUser: UserPayload) {
    const delivery = await prisma.delivery.findUnique({
      where: { id: deliveryId },
      include: {
        customer: {
          select: { id: true, name: true, email: true, phone: true },
        },
        driver: {
          select: { id: true, name: true, phone: true },
        },
        statusHistory: {
          orderBy: { createdAt: 'desc' },
          include: {
            changedBy: { select: { id: true, name: true, role: true } },
          },
        },
        trackingEvents: {
          orderBy: { recordedAt: 'desc' },
        },
        assignments: {
          orderBy: { assignedAt: 'desc' },
          include: {
            driver: { select: { id: true, name: true } },
            assignedBy: { select: { id: true, name: true } },
          },
        },
      },
    });

    if (!delivery) {
      throw new NotFoundError('Delivery not found');
    }

    // Authorization checks
    if (currentUser.role === 'CUSTOMER' && delivery.customerId !== currentUser.userId) {
      throw new ForbiddenError('You do not have permission to view this delivery');
    }

    if (currentUser.role === 'DRIVER' && delivery.driverId !== currentUser.userId) {
      throw new ForbiddenError('You do not have permission to view this delivery');
    }

    return delivery;
  }

  static async updateDeliveryStatus(
    deliveryId: string,
    input: UpdateDeliveryStatusInput,
    currentUser: UserPayload
  ) {
    return runInQueue(deliveryId, () =>
      DeliveryService.updateStatusOnce(deliveryId, input, currentUser)
    );
  }

  private static async updateStatusOnce(
    deliveryId: string,
    input: UpdateDeliveryStatusInput,
    currentUser: UserPayload
  ) {
    const delivery = await prisma.delivery.findUnique({
      where: { id: deliveryId },
      include: { driver: true },
    });

    if (!delivery) {
      throw new NotFoundError('Delivery not found');
    }

    const currentStatus = delivery.status;
    const nextStatus = input.status;

    if (currentStatus === nextStatus) {
      throw new BadRequestError(`Delivery is already in state ${currentStatus}`);
    }

    const allowedNextStatuses = VALID_TRANSITIONS[currentStatus] || [];
    if (!allowedNextStatuses.includes(nextStatus)) {
      throw new BadRequestError(
        `Invalid status transition from ${currentStatus} to ${nextStatus}. Allowed transitions: ${allowedNextStatuses.join(', ') || 'None'}`
      );
    }

    // Role-specific transition rules
    if (currentUser.role === 'CUSTOMER') {
      if (delivery.customerId !== currentUser.userId) {
        throw new ForbiddenError('You do not own this delivery');
      }
      if (nextStatus !== 'CANCELLED') {
        throw new ForbiddenError('Customers can only cancel deliveries');
      }
      if (!['PENDING', 'CONFIRMED'].includes(currentStatus)) {
        throw new BadRequestError('Cannot cancel a delivery that is already assigned or in transit');
      }
    } else if (currentUser.role === 'DRIVER') {
      if (delivery.driverId !== currentUser.userId) {
        throw new ForbiddenError('You are not assigned to this delivery');
      }
      const driverAllowed = ['PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED'];
      if (!driverAllowed.includes(nextStatus)) {
        throw new ForbiddenError(`Drivers cannot perform transition to ${nextStatus}`);
      }
    }

    return await prisma.$transaction(async (tx) => {
      const updateData: any = {
        status: nextStatus,
      };

      if (nextStatus === 'DELIVERED') {
        updateData.actualDeliveredTime = new Date();
      }

      const updatedDelivery = await tx.delivery.update({
        where: { id: deliveryId },
        data: updateData,
        include: {
          customer: { select: { id: true, name: true, email: true } },
          driver: { select: { id: true, name: true } },
        },
      });

      await tx.deliveryStatusHistory.create({
        data: {
          deliveryId,
          previousStatus: currentStatus,
          newStatus: nextStatus,
          changedById: currentUser.userId,
          note: input.note || `Status updated to ${nextStatus}`,
        },
      });

      // Update driver active delivery count if delivery reaches terminal state or is cancelled
      if (['DELIVERED', 'CANCELLED', 'FAILED'].includes(nextStatus) && delivery.driverId) {
        const driverProfile = await tx.driverProfile.findUnique({
          where: { userId: delivery.driverId },
        });
        if (driverProfile) {
          const newCount = Math.max(0, driverProfile.activeDeliveryCount - 1);
          await tx.driverProfile.update({
            where: { userId: delivery.driverId },
            data: {
              activeDeliveryCount: newCount,
              availabilityStatus: newCount === 0 ? 'AVAILABLE' : driverProfile.availabilityStatus,
            },
          });
        }
      }

      await tx.activityLog.create({
        data: {
          userId: currentUser.userId,
          action: 'DELIVERY_STATUS_CHANGED',
          details: `Delivery ${delivery.trackingNumber} status changed from ${currentStatus} to ${nextStatus}`,
        },
      });

      return updatedDelivery;
    });
  }
}
