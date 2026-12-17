import { BadRequestError, ConflictError, NotFoundError } from '../../shared/errors/app-error.js';
import { getPrismaClient } from '../../infrastructure/database/prisma.js';
import { subscriptionRepository, type SubscriptionWithRelations } from './subscription.repository.js';
import type { CreateSubscriptionInput, ListSubscriptionsQuery } from './subscription.schema.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Midnight UTC on the given day, so date maths never drifts with the clock. */
function startOfDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

function wholeDaysBetween(from: Date, to: Date): number {
  return Math.max(0, Math.ceil((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY_MS));
}

export class SubscriptionService {
  async create(input: CreateSubscriptionInput): Promise<SubscriptionWithRelations> {
    const prisma = getPrismaClient();

    const [member, plan] = await Promise.all([
      prisma.member.findUnique({ where: { id: input.memberId } }),
      prisma.membershipPlan.findUnique({ where: { id: input.planId } }),
    ]);

    if (!member) throw new NotFoundError(`No member with id '${input.memberId}'`);
    if (!plan) throw new BadRequestError(`No membership plan with id '${input.planId}'`, 'PLAN_NOT_FOUND');

    // One open subscription per member: two would both charge and both count.
    const open = await subscriptionRepository.findOpenForMember(member.id);
    if (open) {
      throw new ConflictError(
        `This member already has an open subscription (${open.id}, ${open.status})`
      );
    }

    const startDate = startOfDay(input.startDate ? new Date(`${input.startDate}T00:00:00.000Z`) : new Date());
    const endDate = addDays(startDate, plan.durationDays);

    const created = await subscriptionRepository.create({
      memberId: member.id,
      planId: plan.id,
      startDate,
      endDate,
    });

    // The member row carries the plan they are on, and the subscription carries
    // the plan they bought. Left alone, the two disagreed as soon as a member
    // moved to another plan, so the member row follows the subscription.
    await prisma.member.update({ where: { id: member.id }, data: { planId: plan.id } });

    return created;
  }

  async list(query: ListSubscriptionsQuery): Promise<{
    items: SubscriptionWithRelations[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const { items, total } = await subscriptionRepository.list(query);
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

  async getById(id: string): Promise<SubscriptionWithRelations> {
    const subscription = await subscriptionRepository.findById(id);
    if (!subscription) throw new NotFoundError(`No subscription with id '${id}'`);

    // A read must not report a membership that has ended as still running just
    // because the expiry sweep has not run yet.
    if (subscription.status === 'ACTIVE' && subscription.endDate.getTime() < Date.now()) {
      return subscriptionRepository.update(subscription.id, { status: 'EXPIRED' });
    }

    return subscription;
  }

  /**
   * Freezes an active subscription until the given day. The end date is pushed
   * out by the frozen days when the member comes back, not now, so a freeze
   * cannot silently shorten the membership.
   */
  async freeze(id: string, frozenUntil: string): Promise<SubscriptionWithRelations> {
    const subscription = await this.getById(id);

    if (subscription.status !== 'ACTIVE') {
      throw new ConflictError(
        `Only an active subscription can be frozen; this one is ${subscription.status}`
      );
    }

    const until = new Date(`${frozenUntil}T00:00:00.000Z`);
    if (until.getTime() <= subscription.endDate.getTime()) {
      throw new BadRequestError(
        'frozenUntil must be after the subscription end date',
        'FREEZE_OUT_OF_RANGE'
      );
    }

    return subscriptionRepository.update(id, {
      status: 'FROZEN',
      frozenFrom: new Date(),
      frozenUntil: until,
    });
  }

  async unfreeze(id: string): Promise<SubscriptionWithRelations> {
    const subscription = await this.getById(id);

    if (subscription.status !== 'FROZEN') {
      throw new ConflictError(
        `Only a frozen subscription can be resumed; this one is ${subscription.status}`
      );
    }

    const frozenFrom = subscription.frozenFrom ?? new Date();
    const frozenDays = wholeDaysBetween(frozenFrom, new Date());
    const extendedEnd = addDays(subscription.endDate, frozenDays);

    return subscriptionRepository.update(id, {
      status: 'ACTIVE',
      frozenFrom: null,
      frozenUntil: null,
      endDate: extendedEnd,
    });
  }

  async cancel(id: string): Promise<SubscriptionWithRelations> {
    const subscription = await this.getById(id);

    if (subscription.status === 'CANCELLED') {
      throw new ConflictError('This subscription is already cancelled');
    }
    if (subscription.status === 'EXPIRED') {
      throw new ConflictError('An expired subscription cannot be cancelled');
    }

    const cancelled = await subscriptionRepository.update(id, {
      status: 'CANCELLED',
      cancelledAt: new Date(),
    });

    // A member with no running membership is not on a plan.
    await getPrismaClient().member.updateMany({
      where: { id: subscription.memberId, planId: subscription.planId },
      data: { planId: null },
    });

    return cancelled;
  }

  /** Brings expired subscriptions up to date. Safe to call as often as you like. */
  async expireOverdue(): Promise<{ expired: number }> {
    const prisma = getPrismaClient();
    const due = await prisma.subscription.findMany({
      where: { status: 'ACTIVE', endDate: { lt: new Date() } },
      select: { id: true, memberId: true, planId: true },
    });

    const expired = await subscriptionRepository.expireOverdue(new Date());

    if (due.length > 0) {
      await prisma.member.updateMany({
        where: { id: { in: due.map((row) => row.memberId) }, planId: { not: null } },
        data: { planId: null },
      });
    }

    return { expired };
  }
}

export const subscriptionService = new SubscriptionService();
