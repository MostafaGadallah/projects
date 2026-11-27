import { prisma } from '../config/database';
import { NotFoundError } from '../utils/errors';

export class TrackingService {
  static async getTrackingInfoByTrackingNumber(trackingNumber: string) {
    const delivery = await prisma.delivery.findUnique({
      where: { trackingNumber: trackingNumber.trim() },
      select: {
        id: true,
        trackingNumber: true,
        status: true,
        packageDescription: true,
        pickupAddressText: true,
        deliveryAddressText: true,
        recipientName: true,
        estimatedDeliveryTime: true,
        actualDeliveredTime: true,
        createdAt: true,
        updatedAt: true,
        statusHistory: {
          orderBy: { createdAt: 'desc' },
          select: {
            newStatus: true,
            note: true,
            createdAt: true,
          },
        },
        trackingEvents: {
          orderBy: { recordedAt: 'desc' },
          take: 10,
          select: {
            latitude: true,
            longitude: true,
            status: true,
            note: true,
            recordedAt: true,
          },
        },
        driver: {
          select: {
            name: true,
            driverProfile: {
              select: {
                vehicleType: true,
              },
            },
          },
        },
      },
    });

    if (!delivery) {
      throw new NotFoundError(`No delivery found with tracking number '${trackingNumber}'`);
    }

    const latestLocation = delivery.trackingEvents[0] || null;

    return {
      trackingNumber: delivery.trackingNumber,
      currentStatus: delivery.status,
      packageDescription: delivery.packageDescription,
      pickupSummary: delivery.pickupAddressText,
      destinationSummary: delivery.deliveryAddressText,
      recipientName: delivery.recipientName,
      estimatedDeliveryTime: delivery.estimatedDeliveryTime,
      actualDeliveredTime: delivery.actualDeliveredTime,
      createdAt: delivery.createdAt,
      latestLocation: latestLocation
        ? {
            latitude: latestLocation.latitude,
            longitude: latestLocation.longitude,
            recordedAt: latestLocation.recordedAt,
            note: latestLocation.note,
          }
        : null,
      assignedDriver: delivery.driver
        ? {
            name: delivery.driver.name,
            vehicleType: delivery.driver.driverProfile?.vehicleType || 'Vehicle',
          }
        : null,
      timeline: delivery.statusHistory.map((h) => ({
        status: h.newStatus,
        note: h.note,
        timestamp: h.createdAt,
      })),
      recentEvents: delivery.trackingEvents.map((e) => ({
        latitude: e.latitude,
        longitude: e.longitude,
        status: e.status,
        note: e.note,
        timestamp: e.recordedAt,
      })),
    };
  }
}
