import { getPrismaClient } from '../../infrastructure/database/prisma.js';

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function startOfUtcMonth(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

function previousMonthStart(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - 1, 1));
}

export interface Overview {
  members: { total: number; byStatus: Record<string, number> };
  subscriptions: { active: number; frozen: number; expiringInSevenDays: number };
  revenue: { thisMonthCents: number; lastMonthCents: number; refundedThisMonthCents: number };
  checkIns: { today: number; lastSevenDays: number };
  generatedAt: string;
}

/**
 * Everything here is counted from the tables at request time. Nothing is
 * cached or stored, so a number can never disagree with the rows it came from.
 */
export class StatsService {
  async overview(now: Date = new Date()): Promise<Overview> {
    const prisma = getPrismaClient();

    const todayStart = startOfUtcDay(now);
    const tomorrowStart = new Date(todayStart.getTime() + DAY_MS);
    const weekStart = new Date(todayStart.getTime() - 6 * DAY_MS);
    const monthStart = startOfUtcMonth(now);
    const lastMonthStart = previousMonthStart(now);

    const [
      memberGroups,
      activeSubscriptions,
      frozenSubscriptions,
      expiringSoon,
      paidThisMonth,
      paidLastMonth,
      refundedThisMonth,
      checkInsToday,
      checkInsWeek,
    ] = await Promise.all([
      prisma.member.groupBy({ by: ['status'], _count: { _all: true } }),
      prisma.subscription.count({ where: { status: 'ACTIVE' } }),
      prisma.subscription.count({ where: { status: 'FROZEN' } }),
      prisma.subscription.count({
        where: {
          status: 'ACTIVE',
          endDate: { gte: now, lt: new Date(todayStart.getTime() + 7 * DAY_MS) },
        },
      }),
      prisma.payment.aggregate({
        where: { status: 'PAID', paidAt: { gte: monthStart, lt: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)) } },
        _sum: { amountCents: true },
      }),
      prisma.payment.aggregate({
        where: { status: 'PAID', paidAt: { gte: lastMonthStart, lt: monthStart } },
        _sum: { amountCents: true },
      }),
      prisma.payment.aggregate({
        where: { status: 'REFUNDED', refundedAt: { gte: monthStart } },
        _sum: { amountCents: true },
      }),
      prisma.checkIn.count({ where: { checkedInAt: { gte: todayStart, lt: tomorrowStart } } }),
      prisma.checkIn.count({ where: { checkedInAt: { gte: weekStart, lt: tomorrowStart } } }),
    ]);

    const byStatus: Record<string, number> = {};
    let total = 0;
    for (const group of memberGroups) {
      byStatus[group.status] = group._count._all;
      total += group._count._all;
    }

    return {
      members: { total, byStatus },
      subscriptions: { active: activeSubscriptions, frozen: frozenSubscriptions, expiringInSevenDays: expiringSoon },
      revenue: {
        thisMonthCents: paidThisMonth._sum.amountCents ?? 0,
        lastMonthCents: paidLastMonth._sum.amountCents ?? 0,
        refundedThisMonthCents: refundedThisMonth._sum.amountCents ?? 0,
      },
      checkIns: { today: checkInsToday, lastSevenDays: checkInsWeek },
      generatedAt: now.toISOString(),
    };
  }
}

export const statsService = new StatsService();
