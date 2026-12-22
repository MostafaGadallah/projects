import { randomUUID } from 'crypto';
import { ConflictError, NotFoundError } from '../../shared/errors/app-error.js';
import { getPrismaClient } from '../../infrastructure/database/prisma.js';
import { runInQueue } from '../../shared/utils/queue.js';
import type { CreatePaymentInput, ListPaymentsQuery } from './payment.schema.js';

export interface PaymentRecord {
  id: string;
  subscriptionId: string;
  amountCents: number;
  method: string;
  status: string;
  reference: string;
  paidAt: Date;
  refundedAt: Date | null;
}

/**
 * Records money taken for a subscription. There is no card processor here on
 * purpose: the project runs with one command and no account, so a payment is a
 * ledger entry the front desk makes, and a refund is the entry being reversed.
 */
export class PaymentService {
  async create(input: CreatePaymentInput): Promise<PaymentRecord> {
    return runInQueue(input.subscriptionId, () => this.createOnce(input));
  }

  private async createOnce(input: CreatePaymentInput): Promise<PaymentRecord> {
    const prisma = getPrismaClient();

    const subscription = await prisma.subscription.findUnique({
      where: { id: input.subscriptionId },
    });
    if (!subscription) throw new NotFoundError(`No subscription with id '${input.subscriptionId}'`);

    if (subscription.status === 'CANCELLED' || subscription.status === 'EXPIRED') {
      throw new ConflictError(
        `This subscription is ${subscription.status}; nothing can be charged for it`,
        'SUBSCRIPTION_CLOSED'
      );
    }

    const existing = await prisma.payment.findFirst({
      where: { subscriptionId: subscription.id, status: 'PAID' },
    });
    if (existing) {
      throw new ConflictError(
        `This subscription is already paid (${existing.reference}); refund it before taking another payment`,
        'ALREADY_PAID'
      );
    }

    const payment = await prisma.payment.create({
      data: {
        subscriptionId: subscription.id,
        amountCents: input.amountCents,
        method: input.method,
        reference: `PAY-${randomUUID().slice(0, 8).toUpperCase()}`,
      },
    });

    // A subscription paid for in full starts running.
    if (subscription.status === 'PENDING') {
      await prisma.subscription.update({
        where: { id: subscription.id },
        data: { status: 'ACTIVE' },
      });
    }

    return payment;
  }

  async list(query: ListPaymentsQuery): Promise<{
    items: PaymentRecord[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const prisma = getPrismaClient();
    const where: Record<string, unknown> = {};
    if (query.subscriptionId) where.subscriptionId = query.subscriptionId;
    if (query.status) where.status = query.status;

    const [items, total] = await Promise.all([
      prisma.payment.findMany({
        where,
        orderBy: { paidAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.payment.count({ where }),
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

  async getById(id: string): Promise<PaymentRecord> {
    const payment = await getPrismaClient().payment.findUnique({ where: { id } });
    if (!payment) throw new NotFoundError(`No payment with id '${id}'`);
    return payment;
  }

  /**
   * Reverses a payment. The subscription it paid for is cancelled, because the
   * money is gone and the membership should not keep running on it.
   */
  async refund(id: string): Promise<PaymentRecord> {
    const prisma = getPrismaClient();
    const payment = await this.getById(id);

    if (payment.status === 'REFUNDED') {
      throw new ConflictError('This payment has already been refunded');
    }

    const refunded = await prisma.payment.update({
      where: { id },
      data: { status: 'REFUNDED', refundedAt: new Date() },
    });

    const subscription = await prisma.subscription.findUnique({
      where: { id: payment.subscriptionId },
      select: { memberId: true, planId: true },
    });

    await prisma.subscription.updateMany({
      where: { id: payment.subscriptionId, status: { in: ['PENDING', 'ACTIVE', 'FROZEN'] } },
      data: { status: 'CANCELLED', cancelledAt: new Date() },
    });

    // Same rule as a cancellation made by hand: the member is no longer on the
    // plan their money paid for, so the member row must not keep saying they are.
    if (subscription) {
      await prisma.member.updateMany({
        where: { id: subscription.memberId, planId: subscription.planId },
        data: { planId: null },
      });
    }

    return refunded;
  }
}

export const paymentService = new PaymentService();
