import { ConflictError, NotFoundError } from '../../shared/errors/app-error.js';
import { getPrismaClient } from '../../infrastructure/database/prisma.js';
import type { CreateCheckInInput, ListCheckInsQuery } from './checkin.schema.js';

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export interface CheckInRecord {
  id: string;
  memberId: string;
  subscriptionId: string | null;
  checkedInAt: Date;
  member?: { id: string; fullName: string };
}

export class CheckInService {
  /**
   * Records a visit. A member with no running subscription is turned away here,
   * which is the rule the front desk actually needs: the check-in is the moment
   * an expired membership matters.
   */
  async create(input: CreateCheckInInput): Promise<CheckInRecord> {
    const prisma = getPrismaClient();

    const member = await prisma.member.findUnique({ where: { id: input.memberId } });
    if (!member) throw new NotFoundError(`No member with id '${input.memberId}'`);

    const subscription = await prisma.subscription.findFirst({
      where: { memberId: member.id, status: { in: ['ACTIVE', 'FROZEN', 'PENDING'] } },
      orderBy: { createdAt: 'desc' },
    });

    if (!subscription) {
      throw new ConflictError('This member has no running subscription', 'NO_SUBSCRIPTION');
    }

    if (subscription.status !== 'ACTIVE') {
      throw new ConflictError(
        `This member's subscription is ${subscription.status}`,
        'SUBSCRIPTION_NOT_ACTIVE'
      );
    }

    const now = new Date();
    if (subscription.endDate.getTime() < now.getTime()) {
      // Keep the record honest: the subscription is over even if the sweep has
      // not run yet.
      await prisma.subscription.update({
        where: { id: subscription.id },
        data: { status: 'EXPIRED' },
      });
      throw new ConflictError(
        'This membership ended on ' + subscription.endDate.toISOString().slice(0, 10),
        'SUBSCRIPTION_EXPIRED'
      );
    }

    const alreadyToday = await prisma.checkIn.findFirst({
      where: {
        memberId: member.id,
        checkedInAt: { gte: startOfUtcDay(now), lt: new Date(startOfUtcDay(now).getTime() + DAY_MS) },
      },
    });

    if (alreadyToday) {
      throw new ConflictError(
        `This member already checked in today at ${alreadyToday.checkedInAt.toISOString().slice(11, 16)}`,
        'ALREADY_CHECKED_IN'
      );
    }

    const checkIn = await prisma.checkIn.create({
      data: { memberId: member.id, subscriptionId: subscription.id },
      include: { member: { select: { id: true, fullName: true } } },
    });

    return checkIn;
  }

  async list(query: ListCheckInsQuery): Promise<{
    items: CheckInRecord[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const prisma = getPrismaClient();
    const where: Record<string, unknown> = {};
    if (query.memberId) where.memberId = query.memberId;
    if (query.date) {
      const from = new Date(`${query.date}T00:00:00.000Z`);
      where.checkedInAt = { gte: from, lt: new Date(from.getTime() + DAY_MS) };
    }

    const [items, total] = await Promise.all([
      prisma.checkIn.findMany({
        where,
        include: { member: { select: { id: true, fullName: true } } },
        orderBy: { checkedInAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.checkIn.count({ where }),
    ]);

    return {
      items,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }
}

export const checkInService = new CheckInService();
