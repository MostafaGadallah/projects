import type { Prisma } from '@prisma/client';
import { getPrismaClient } from '../../infrastructure/database/prisma.js';
import type { ListSubscriptionsQuery } from './subscription.schema.js';

const withRelations = {
  member: { select: { id: true, fullName: true, email: true } },
  plan: { select: { id: true, name: true, priceCents: true, durationDays: true } },
} satisfies Prisma.SubscriptionInclude;

export type SubscriptionWithRelations = Prisma.SubscriptionGetPayload<{
  include: typeof withRelations;
}>;

export class SubscriptionRepository {
  async create(data: {
    memberId: string;
    planId: string;
    startDate: Date;
    endDate: Date;
  }): Promise<SubscriptionWithRelations> {
    return getPrismaClient().subscription.create({ data, include: withRelations });
  }

  async list(
    query: ListSubscriptionsQuery
  ): Promise<{ items: SubscriptionWithRelations[]; total: number }> {
    const prisma = getPrismaClient();
    const where: Prisma.SubscriptionWhereInput = {};
    if (query.status) where.status = query.status;
    if (query.memberId) where.memberId = query.memberId;

    const [items, total] = await Promise.all([
      prisma.subscription.findMany({
        where,
        include: withRelations,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.subscription.count({ where }),
    ]);

    return { items, total };
  }

  async findById(id: string): Promise<SubscriptionWithRelations | null> {
    return getPrismaClient().subscription.findUnique({ where: { id }, include: withRelations });
  }

  async findOpenForMember(memberId: string): Promise<SubscriptionWithRelations | null> {
    return getPrismaClient().subscription.findFirst({
      where: { memberId, status: { in: ['PENDING', 'ACTIVE', 'FROZEN'] } },
      include: withRelations,
    });
  }

  async update(
    id: string,
    data: Prisma.SubscriptionUpdateInput
  ): Promise<SubscriptionWithRelations> {
    return getPrismaClient().subscription.update({ where: { id }, data, include: withRelations });
  }

  /** Marks every ACTIVE subscription whose end date has passed as EXPIRED. */
  async expireOverdue(now: Date): Promise<number> {
    const result = await getPrismaClient().subscription.updateMany({
      where: { status: 'ACTIVE', endDate: { lt: now } },
      data: { status: 'EXPIRED' },
    });
    return result.count;
  }
}

export const subscriptionRepository = new SubscriptionRepository();
