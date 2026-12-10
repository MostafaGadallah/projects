import { prisma } from '../config/prisma.js';
import { OrderStatus } from '../types/index.js';

export type TimeRange = '7D' | '30D' | '90D' | '1Y';

export class AnalyticsService {
  static async getOverview() {
    const [
      totalOrders,
      totalProducts,
      totalCustomers,
      nonCancelledOrders,
      ordersByStatus,
    ] = await Promise.all([
      prisma.order.count(),
      prisma.product.count(),
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.order.findMany({
        where: { status: { not: 'CANCELLED' as OrderStatus } },
        select: { totalAmount: true },
      }),
      prisma.order.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),
    ]);

    const totalRevenue = Number(
      nonCancelledOrders.reduce((sum, o) => sum + o.totalAmount, 0).toFixed(2)
    );

    const validOrderCount = nonCancelledOrders.length;
    const averageOrderValue =
      validOrderCount > 0
        ? Number((totalRevenue / validOrderCount).toFixed(2))
        : 0;

    const statusCounts: Record<string, number> = {
      PENDING: 0,
      CONFIRMED: 0,
      PROCESSING: 0,
      SHIPPED: 0,
      DELIVERED: 0,
      CANCELLED: 0,
    };

    ordersByStatus.forEach((group) => {
      statusCounts[group.status] = group._count._all;
    });

    return {
      totalRevenue,
      totalOrders,
      totalProducts,
      totalCustomers,
      averageOrderValue,
      statusCounts,
    };
  }

  static async getRevenueAnalytics(range: TimeRange = '30D') {
    const now = new Date();
    let daysAgo = 30;

    if (range === '7D') daysAgo = 7;
    else if (range === '90D') daysAgo = 90;
    else if (range === '1Y') daysAgo = 365;

    const startDate = new Date();
    startDate.setDate(now.getDate() - daysAgo);

    const orders = await prisma.order.findMany({
      where: {
        createdAt: { gte: startDate },
        status: { not: 'CANCELLED' as OrderStatus },
      },
      select: {
        createdAt: true,
        totalAmount: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    // Group by Date YYYY-MM-DD
    const dateMap = new Map<string, { revenue: number; orders: number }>();

    // Pre-populate date map for continuous chart line
    for (let i = daysAgo - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(now.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      dateMap.set(dateStr, { revenue: 0, orders: 0 });
    }

    orders.forEach((o) => {
      const dateStr = o.createdAt.toISOString().split('T')[0];
      const existing = dateMap.get(dateStr) || { revenue: 0, orders: 0 };
      dateMap.set(dateStr, {
        revenue: Number((existing.revenue + o.totalAmount).toFixed(2)),
        orders: existing.orders + 1,
      });
    });

    return Array.from(dateMap.entries()).map(([date, val]) => ({
      date,
      revenue: val.revenue,
      orders: val.orders,
    }));
  }

  static async getTopProducts(limit: number = 5) {
    // `?limit=abc` used to arrive as NaN and slice the list down to nothing.
    const take = Number.isFinite(limit) && limit > 0 ? Math.min(Math.trunc(limit), 100) : 5;

    const orderItems = await prisma.orderItem.findMany({
      where: {
        order: {
          status: { not: 'CANCELLED' as OrderStatus },
        },
      },
      include: {
        product: {
          select: { id: true, name: true, imageUrl: true, price: true, stock: true },
        },
      },
    });

    const productMap = new Map<
      string,
      {
        productId: string;
        name: string;
        imageUrl: string;
        price: number;
        stock: number;
        unitsSold: number;
        revenue: number;
        orderCount: number;
      }
    >();

    orderItems.forEach((item) => {
      const existing = productMap.get(item.productId) || {
        productId: item.productId,
        name: item.product.name,
        imageUrl: item.product.imageUrl,
        price: item.product.price,
        stock: item.product.stock,
        unitsSold: 0,
        revenue: 0,
        orderCount: 0,
      };

      productMap.set(item.productId, {
        ...existing,
        unitsSold: existing.unitsSold + item.quantity,
        revenue: Number((existing.revenue + item.unitPrice * item.quantity).toFixed(2)),
        orderCount: existing.orderCount + 1,
      });
    });

    const sortedProducts = Array.from(productMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, take);

    return sortedProducts;
  }

  static async getOrderStatusDistribution() {
    const ordersByStatus = await prisma.order.groupBy({
      by: ['status'],
      _count: { _all: true },
    });

    const distribution: Record<string, number> = {
      PENDING: 0,
      CONFIRMED: 0,
      PROCESSING: 0,
      SHIPPED: 0,
      DELIVERED: 0,
      CANCELLED: 0,
    };

    ordersByStatus.forEach((group) => {
      distribution[group.status] = group._count._all;
    });

    return distribution;
  }
}
