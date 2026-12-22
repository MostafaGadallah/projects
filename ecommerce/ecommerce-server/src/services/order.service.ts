import { prisma } from '../config/prisma.js';
import { ApiError } from '../utils/apiError.js';
import { OrderStatus, Role } from '../types/index.js';
import { notificationService } from './notification.service.js';

// The order of the happy path. Cancelled is handled separately because it is
// reachable from any stage that is not terminal.
const ORDER_STAGES: OrderStatus[] = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];

// Cancelling puts the reserved stock back. Once a parcel is with the courier
// that stock has physically left, so a shipped order is not cancellable: a
// return is a different flow from a cancellation.
const CANCELLABLE_STAGES: OrderStatus[] = ['PENDING', 'CONFIRMED', 'PROCESSING'];

export interface CreateOrderParams {
  shippingAddress: string;
  city: string;
  phone: string;
  notes?: string;
}

// SQLite runs one write transaction at a time. Two checkouts that arrive
// together used to hold each other's lock until both timed out and answered
// 500, so checkouts now run one after the other and the second one sees the
// stock the first one left.
let checkoutQueue: Promise<unknown> = Promise.resolve();

const queueCheckout = <T>(work: () => Promise<T>): Promise<T> => {
  const run = checkoutQueue.then(work, work);
  checkoutQueue = run.then(
    () => undefined,
    () => undefined
  );
  return run;
};

export class OrderService {
  static async checkout(userId: string, data: CreateOrderParams) {
    return queueCheckout(() => OrderService.checkoutOnce(userId, data));
  }

  private static async checkoutOnce(userId: string, data: CreateOrderParams) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, email: true },
    });

    if (!user) {
      throw ApiError.notFound('User account not found');
    }

    const cart = await prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: { product: true },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      throw ApiError.badRequest('Your shopping cart is empty');
    }

    for (const item of cart.items) {
      if (item.product.stock < item.quantity) {
        throw ApiError.badRequest(
          `Insufficient stock for "${item.product.name}". Available: ${item.product.stock}, requested: ${item.quantity}`
        );
      }
    }

    const totalAmount = Number(
      cart.items
        .reduce((sum, item) => sum + item.product.price * item.quantity, 0)
        .toFixed(2)
    );

    const fullAddress = `${data.shippingAddress}, ${data.city} (Phone: ${data.phone})${
      data.notes ? ` [Notes: ${data.notes}]` : ''
    }`;

    const order = await prisma.$transaction(async (tx) => {
      // Stock is taken inside the transaction with a conditional update. The
      // check above only reads: two checkouts started at the same moment both
      // passed it for the last unit, and both decremented, leaving the product
      // at -1 and two customers owning one item. The update below only matches
      // while enough stock is left, so the loser of that race is refused.
      for (const item of cart.items) {
        const reserved = await tx.product.updateMany({
          where: { id: item.productId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });

        if (reserved.count === 0) {
          throw ApiError.badRequest(
            `Insufficient stock for "${item.product.name}". Please refresh your cart.`
          );
        }
      }

      const createdOrder = await tx.order.create({
        data: {
          userId,
          status: 'CONFIRMED' as OrderStatus,
          totalAmount,
          shippingAddress: fullAddress,
          items: {
            create: cart.items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              unitPrice: item.product.price,
            })),
          },
        },
        include: {
          items: {
            include: {
              product: {
                select: { id: true, name: true, imageUrl: true, slug: true },
              },
            },
          },
        },
      });

      await tx.cartItem.deleteMany({
        where: { cartId: cart.id },
      });

      return createdOrder;
    });

    // Fire non-blocking order confirmation notification
    notificationService.sendOrderConfirmation({
      orderId: order.id,
      customerName: user.name,
      customerEmail: user.email,
      totalAmount: order.totalAmount,
      shippingAddress: order.shippingAddress,
      itemCount: order.items.reduce((sum, i) => sum + i.quantity, 0),
      placedAt: order.createdAt,
    }).catch((err) => {
      console.error('[NotificationService Error]:', err);
    });

    return order;
  }

  static async getUserOrders(userId: string) {
    return prisma.order.findMany({
      where: { userId },
      include: {
        items: {
          include: {
            product: {
              select: { id: true, name: true, imageUrl: true, slug: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async getOrderById(orderId: string, userId: string, role: Role) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        user: {
          select: { id: true, name: true, email: true },
        },
        items: {
          include: {
            product: {
              select: { id: true, name: true, imageUrl: true, slug: true },
            },
          },
        },
      },
    });

    if (!order) {
      throw ApiError.notFound('Order not found');
    }

    if (role !== 'ADMIN' && order.userId !== userId) {
      throw ApiError.forbidden('You do not have permission to view this order');
    }

    return order;
  }

  static async getAllOrdersAdmin() {
    return prisma.order.findMany({
      include: {
        user: {
          select: { id: true, name: true, email: true },
        },
        items: {
          include: {
            product: {
              select: { id: true, name: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async updateOrderStatusAdmin(orderId: string, status: OrderStatus) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (!order) {
      throw ApiError.notFound('Order not found');
    }

    // Delivered and cancelled are terminal: moving out of them would rewrite
    // history (and, for a cancellation, break the stock count below).
    if (order.status === 'CANCELLED' || order.status === 'DELIVERED') {
      throw ApiError.conflict(`This order is ${order.status.toLowerCase()} and its status can no longer change`);
    }

    if (
      status === 'CANCELLED' &&
      !CANCELLABLE_STAGES.includes(order.status as OrderStatus)
    ) {
      throw ApiError.conflict(
        `This order is already ${order.status.toLowerCase()} and can no longer be cancelled`
      );
    }

    // Status only moves forward. Without this a shipped order could be pushed
    // back to processing, which silently rewrites what already happened.
    if (status !== 'CANCELLED') {
      const stage = ORDER_STAGES.indexOf(status);
      const currentStage = ORDER_STAGES.indexOf(order.status as OrderStatus);
      if (stage < currentStage) {
        throw ApiError.conflict(
          `This order is already ${order.status.toLowerCase()}; its status can only move forward`
        );
      }
    }

    const include = {
      items: { include: { product: { select: { id: true, name: true } } } },
    } as const;

    // Cancelling returns the reserved stock; checkout had taken it out. The
    // status move is a single conditional statement, so of two cancellations
    // that both read a cancellable status only one restores the stock. It is
    // not an interactive transaction: with SQLite two of those wait on each
    // other's write lock and both fail.
    if (status === 'CANCELLED') {
      const claimed = await prisma.order.updateMany({
        where: { id: orderId, status: { in: CANCELLABLE_STAGES } },
        data: { status },
      });

      if (claimed.count === 0) {
        throw ApiError.conflict(
          `This order is already ${order.status.toLowerCase()} and can no longer be cancelled`
        );
      }

      try {
        await prisma.$transaction(
          order.items.map((item) =>
            prisma.product.update({
              where: { id: item.productId },
              data: { stock: { increment: item.quantity } },
            })
          )
        );
      } catch (error) {
        await prisma.order.updateMany({
          where: { id: orderId, status: 'CANCELLED' },
          data: { status: order.status },
        });
        throw error;
      }

      return prisma.order.findUniqueOrThrow({ where: { id: orderId }, include });
    }

    return prisma.order.update({ where: { id: orderId }, data: { status }, include });
  }
}
