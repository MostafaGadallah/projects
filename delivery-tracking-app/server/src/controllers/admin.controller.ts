import { Request, Response, NextFunction } from 'express';
import { DriverService } from '../services/driver.service';
import { AuthService } from '../services/auth.service';
import { prisma } from '../config/database';
import { sendSuccess } from '../utils/response';
import { deliveryListQuerySchema } from '../validators/delivery.validator';

export class AdminController {
  static async createUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await AuthService.register(req.body, { allowAdminRole: true });
      sendSuccess(res, result, 'User created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  static async listDrivers(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const drivers = await DriverService.listDrivers();
      sendSuccess(res, drivers, 'Drivers list fetched successfully');
    } catch (error) {
      next(error);
    }
  }

  static async getDriverById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const driverId = String(req.params.id);
      const driver = await DriverService.getDriverById(driverId);
      sendSuccess(res, driver, 'Driver details fetched successfully');
    } catch (error) {
      next(error);
    }
  }

  static async updateDriverStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const driverId = String(req.params.id);
      const updatedProfile = await DriverService.updateDriverStatus(driverId, req.body);
      sendSuccess(res, updatedProfile, 'Driver status updated successfully');
    } catch (error) {
      next(error);
    }
  }

  static async assignDriver(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const deliveryId = String(req.params.deliveryId);
      const adminUserId = req.user!.userId;
      const result = await DriverService.assignDriver(deliveryId, adminUserId, req.body);
      sendSuccess(res, result, 'Driver assigned successfully');
    } catch (error) {
      next(error);
    }
  }

  static async reassignDriver(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const deliveryId = String(req.params.deliveryId);
      const adminUserId = req.user!.userId;
      const result = await DriverService.reassignDriver(deliveryId, adminUserId, req.body);
      sendSuccess(res, result, 'Driver reassigned successfully');
    } catch (error) {
      next(error);
    }
  }

  static async getAllDeliveries(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = deliveryListQuerySchema.parse(req.query);
      const status = query.status;
      // The validator only checks that these are digits, so `page=0` used to
      // reach Prisma as a negative skip and `limit=100000` as an unbounded
      // read. Clamp them the way the customer listing already does.
      const page = Math.max(1, parseInt(query.page ?? '1', 10) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(query.limit ?? '20', 10) || 20));
      const skip = (page - 1) * limit;

      const where: any = {};
      if (status) {
        where.status = status;
      }

      const [deliveries, total] = await Promise.all([
        prisma.delivery.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: {
            customer: { select: { id: true, name: true, email: true, phone: true } },
            driver: { select: { id: true, name: true, phone: true } },
          },
        }),
        prisma.delivery.count({ where }),
      ]);

      sendSuccess(res, deliveries, 'All deliveries fetched successfully', 200, {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      });
    } catch (error) {
      next(error);
    }
  }

  static async getPlatformStats(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const [totalUsers, totalCustomers, totalDrivers, totalDeliveries, activeDeliveries, deliveredCount] =
        await Promise.all([
          prisma.user.count(),
          prisma.user.count({ where: { role: 'CUSTOMER' } }),
          prisma.user.count({ where: { role: 'DRIVER' } }),
          prisma.delivery.count(),
          prisma.delivery.count({
            where: { status: { in: ['PENDING', 'CONFIRMED', 'ASSIGNED', 'PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY'] } },
          }),
          prisma.delivery.count({ where: { status: 'DELIVERED' } }),
        ]);

      sendSuccess(res, {
        totalUsers,
        totalCustomers,
        totalDrivers,
        totalDeliveries,
        activeDeliveries,
        deliveredCount,
      }, 'Platform statistics fetched successfully');
    } catch (error) {
      next(error);
    }
  }
}
