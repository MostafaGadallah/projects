import { prisma } from '../config/database';
import { AssignDriverInput, UpdateTrackingInput, UpdateDriverStatusInput } from '../validators/delivery.validator';
import { NotFoundError, BadRequestError, ForbiddenError, ConflictError } from '../utils/errors';
import { runInQueue } from '../utils/queue';

export class DriverService {
  static async listDrivers() {
    const drivers = await prisma.user.findMany({
      where: { role: 'DRIVER' },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        status: true,
        createdAt: true,
        driverProfile: true,
        _count: {
          select: { driverDeliveries: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return drivers;
  }

  static async getDriverById(driverUserId: string) {
    const driver = await prisma.user.findFirst({
      where: { id: driverUserId, role: 'DRIVER' },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        status: true,
        createdAt: true,
        driverProfile: true,
        driverDeliveries: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            trackingNumber: true,
            status: true,
            pickupAddressText: true,
            deliveryAddressText: true,
            createdAt: true,
          },
        },
      },
    });

    if (!driver) {
      throw new NotFoundError('Driver not found');
    }

    return driver;
  }

  static async updateDriverStatus(driverUserId: string, input: UpdateDriverStatusInput) {
    const driver = await prisma.user.findFirst({
      where: { id: driverUserId, role: 'DRIVER' },
      include: { driverProfile: true },
    });

    if (!driver) {
      throw new NotFoundError('Driver not found');
    }

    return await prisma.$transaction(async (tx) => {
      if (input.active === false) {
        // Deactivating a driver who is still carrying deliveries leaves them
        // assigned to an account that cannot accept, move or complete anything,
        // and the customer watches a delivery that has stopped.
        const openDeliveries = await tx.delivery.count({
          where: {
            driverId: driverUserId,
            status: { notIn: ['DELIVERED', 'CANCELLED', 'FAILED'] },
          },
        });
        if (openDeliveries > 0) {
          throw new ConflictError(
            `This driver still has ${openDeliveries} delivery(ies) in progress; reassign or close them first`
          );
        }
      }

      if (input.active !== undefined) {
        await tx.user.update({
          where: { id: driverUserId },
          data: { status: input.active ? 'ACTIVE' : 'INACTIVE' },
        });
      }

      const updateData: any = {};
      if (input.vehicleType !== undefined) updateData.vehicleType = input.vehicleType;
      if (input.vehiclePlate !== undefined) updateData.vehiclePlate = input.vehiclePlate;
      if (input.availabilityStatus !== undefined) updateData.availabilityStatus = input.availabilityStatus;

      const profile = await tx.driverProfile.upsert({
        where: { userId: driverUserId },
        create: {
          userId: driverUserId,
          vehicleType: input.vehicleType || null,
          vehiclePlate: input.vehiclePlate || null,
          availabilityStatus: input.availabilityStatus || 'OFFLINE',
        },
        update: updateData,
      });

      return profile;
    });
  }

  static async assignDriver(deliveryId: string, adminUserId: string, input: AssignDriverInput) {
    return runInQueue(deliveryId, () => DriverService.assignOnce(deliveryId, adminUserId, input));
  }

  private static async assignOnce(deliveryId: string, adminUserId: string, input: AssignDriverInput) {
    const delivery = await prisma.delivery.findUnique({
      where: { id: deliveryId },
    });

    if (!delivery) {
      throw new NotFoundError('Delivery not found');
    }

    if (!['PENDING', 'CONFIRMED'].includes(delivery.status)) {
      throw new BadRequestError(`Cannot assign driver to delivery with status ${delivery.status}`);
    }

    const driverUser = await prisma.user.findFirst({
      where: { id: input.driverId, role: 'DRIVER' },
      include: { driverProfile: true },
    });

    if (!driverUser) {
      throw new BadRequestError('Target user is not a valid driver');
    }

    if (driverUser.status !== 'ACTIVE') {
      throw new BadRequestError('Cannot assign delivery to an inactive driver');
    }

    return await prisma.$transaction(async (tx) => {
      const assignment = await tx.deliveryAssignment.create({
        data: {
          deliveryId,
          driverId: input.driverId,
          assignedById: adminUserId,
          status: 'PENDING',
          note: input.note || 'Driver assigned by administrator',
        },
      });

      const updatedDelivery = await tx.delivery.update({
        where: { id: deliveryId },
        data: {
          driverId: input.driverId,
          status: 'ASSIGNED',
        },
        include: {
          driver: { select: { id: true, name: true, phone: true } },
          customer: { select: { id: true, name: true, phone: true } },
        },
      });

      await tx.deliveryStatusHistory.create({
        data: {
          deliveryId,
          previousStatus: delivery.status,
          newStatus: 'ASSIGNED',
          changedById: adminUserId,
          note: input.note || `Assigned to driver ${driverUser.name}`,
        },
      });

      const currentProfile = driverUser.driverProfile;
      const activeCount = (currentProfile?.activeDeliveryCount || 0) + 1;
      await tx.driverProfile.upsert({
        where: { userId: input.driverId },
        create: {
          userId: input.driverId,
          availabilityStatus: 'BUSY',
          activeDeliveryCount: 1,
        },
        update: {
          activeDeliveryCount: activeCount,
          availabilityStatus: 'BUSY',
        },
      });

      await tx.activityLog.create({
        data: {
          userId: adminUserId,
          action: 'DRIVER_ASSIGNED',
          details: `Assigned driver ${driverUser.name} to delivery ${delivery.trackingNumber}`,
        },
      });

      return { delivery: updatedDelivery, assignment };
    });
  }

  static async reassignDriver(deliveryId: string, adminUserId: string, input: AssignDriverInput) {
    return runInQueue(deliveryId, () => DriverService.reassignOnce(deliveryId, adminUserId, input));
  }

  private static async reassignOnce(deliveryId: string, adminUserId: string, input: AssignDriverInput) {
    const delivery = await prisma.delivery.findUnique({
      where: { id: deliveryId },
    });

    if (!delivery) {
      throw new NotFoundError('Delivery not found');
    }

    if (['DELIVERED', 'CANCELLED', 'FAILED'].includes(delivery.status)) {
      throw new BadRequestError(`Cannot reassign delivery in terminal status ${delivery.status}`);
    }

    // Reassigning to the driver who already has it added another active
    // delivery to their count, so one job read as two and they could never be
    // marked available again.
    if (delivery.driverId === input.driverId) {
      throw new BadRequestError('This delivery is already assigned to that driver');
    }

    const previousDriverId = delivery.driverId;

    const newDriverUser = await prisma.user.findFirst({
      where: { id: input.driverId, role: 'DRIVER' },
      include: { driverProfile: true },
    });

    if (!newDriverUser || newDriverUser.status !== 'ACTIVE') {
      throw new BadRequestError('Target user is not an active driver');
    }

    return await prisma.$transaction(async (tx) => {
      await tx.deliveryAssignment.updateMany({
        where: { deliveryId, status: 'PENDING' },
        data: { status: 'CANCELLED' },
      });

      const newAssignment = await tx.deliveryAssignment.create({
        data: {
          deliveryId,
          driverId: input.driverId,
          assignedById: adminUserId,
          status: 'PENDING',
          note: input.note || 'Delivery reassigned by administrator',
        },
      });

      if (previousDriverId && previousDriverId !== input.driverId) {
        const prevProfile = await tx.driverProfile.findUnique({ where: { userId: previousDriverId } });
        if (prevProfile) {
          const newCount = Math.max(0, prevProfile.activeDeliveryCount - 1);
          await tx.driverProfile.update({
            where: { userId: previousDriverId },
            data: {
              activeDeliveryCount: newCount,
              availabilityStatus: newCount === 0 ? 'AVAILABLE' : prevProfile.availabilityStatus,
            },
          });
        }
      }

      const currentNewCount = (newDriverUser.driverProfile?.activeDeliveryCount || 0) + 1;
      await tx.driverProfile.upsert({
        where: { userId: input.driverId },
        create: {
          userId: input.driverId,
          availabilityStatus: 'BUSY',
          activeDeliveryCount: 1,
        },
        update: {
          activeDeliveryCount: currentNewCount,
          availabilityStatus: 'BUSY',
        },
      });

      const updatedDelivery = await tx.delivery.update({
        where: { id: deliveryId },
        data: {
          driverId: input.driverId,
          status: 'ASSIGNED',
        },
        include: {
          driver: { select: { id: true, name: true, phone: true } },
        },
      });

      await tx.deliveryStatusHistory.create({
        data: {
          deliveryId,
          previousStatus: delivery.status,
          newStatus: 'ASSIGNED',
          changedById: adminUserId,
          note: `Reassigned to driver ${newDriverUser.name}`,
        },
      });

      return { delivery: updatedDelivery, assignment: newAssignment };
    });
  }

  static async getDriverDeliveries(driverUserId: string, statusFilter?: string) {
    const where: any = { driverId: driverUserId };
    if (statusFilter) {
      where.status = statusFilter;
    }

    const deliveries = await prisma.delivery.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        customer: { select: { id: true, name: true, phone: true } },
        trackingEvents: { take: 1, orderBy: { recordedAt: 'desc' } },
      },
    });

    return deliveries;
  }

  static async respondToAssignment(
    deliveryId: string,
    driverUserId: string,
    action: 'ACCEPT' | 'REJECT'
  ) {
    return runInQueue(deliveryId, () =>
      DriverService.respondOnce(deliveryId, driverUserId, action)
    );
  }

  private static async respondOnce(
    deliveryId: string,
    driverUserId: string,
    action: 'ACCEPT' | 'REJECT'
  ) {
    const delivery = await prisma.delivery.findUnique({
      where: { id: deliveryId },
    });

    if (!delivery) {
      throw new NotFoundError('Delivery not found');
    }

    if (delivery.driverId !== driverUserId) {
      throw new ForbiddenError('You are not assigned to this delivery');
    }

    const assignment = await prisma.deliveryAssignment.findFirst({
      where: { deliveryId, driverId: driverUserId, status: 'PENDING' },
      orderBy: { assignedAt: 'desc' },
    });

    return await prisma.$transaction(async (tx) => {
      if (assignment) {
        await tx.deliveryAssignment.update({
          where: { id: assignment.id },
          data: {
            status: action === 'ACCEPT' ? 'ACCEPTED' : 'REJECTED',
            respondedAt: new Date(),
          },
        });
      }

      if (action === 'ACCEPT') {
        const updatedDelivery = await tx.delivery.findUnique({
          where: { id: deliveryId },
          include: { customer: true, driver: true },
        });
        return { message: 'Assignment accepted successfully', delivery: updatedDelivery };
      } else {
        const updatedDelivery = await tx.delivery.update({
          where: { id: deliveryId },
          data: {
            driverId: null,
            status: 'CONFIRMED',
          },
        });

        await tx.deliveryStatusHistory.create({
          data: {
            deliveryId,
            previousStatus: 'ASSIGNED',
            newStatus: 'CONFIRMED',
            changedById: driverUserId,
            note: 'Driver declined assignment',
          },
        });

        const profile = await tx.driverProfile.findUnique({ where: { userId: driverUserId } });
        if (profile) {
          const newCount = Math.max(0, profile.activeDeliveryCount - 1);
          await tx.driverProfile.update({
            where: { userId: driverUserId },
            data: {
              activeDeliveryCount: newCount,
              availabilityStatus: newCount === 0 ? 'AVAILABLE' : profile.availabilityStatus,
            },
          });
        }

        return { message: 'Assignment rejected', delivery: updatedDelivery };
      }
    });
  }

  static async addTrackingEvent(
    deliveryId: string,
    driverUserId: string,
    input: UpdateTrackingInput
  ) {
    const delivery = await prisma.delivery.findUnique({
      where: { id: deliveryId },
    });

    if (!delivery) {
      throw new NotFoundError('Delivery not found');
    }

    if (delivery.driverId !== driverUserId) {
      throw new ForbiddenError('You are not assigned to this delivery');
    }

    // A checkpoint says where the courier is, not what state the delivery is
    // in. Status changes go through the status endpoint, which checks the
    // transition and writes the delivery itself; accepting a status here let a
    // ping put a state in the timeline that the delivery never reached.
    if (input.status !== undefined && input.status !== delivery.status) {
      throw new BadRequestError(
        `A tracking update cannot move the delivery from ${delivery.status} to ${input.status}; use the status endpoint`
      );
    }

    return await prisma.$transaction(async (tx) => {
      const trackingEvent = await tx.trackingEvent.create({
        data: {
          deliveryId,
          latitude: input.latitude,
          longitude: input.longitude,
          status: delivery.status,
          note: input.note || null,
        },
        include: { delivery: { select: { trackingNumber: true } } },
      });

      await tx.driverProfile.upsert({
        where: { userId: driverUserId },
        create: {
          userId: driverUserId,
          currentLat: input.latitude,
          currentLng: input.longitude,
        },
        update: {
          currentLat: input.latitude,
          currentLng: input.longitude,
        },
      });

      return trackingEvent;
    });
  }
}
