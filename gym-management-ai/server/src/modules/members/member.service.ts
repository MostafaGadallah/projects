import { ConflictError, NotFoundError, BadRequestError } from '../../shared/errors/app-error.js';
import { getPrismaClient } from '../../infrastructure/database/prisma.js';
import { memberRepository, type MemberWithPlan } from './member.repository.js';
import type { CreateMemberInput, ListMembersQuery, UpdateMemberInput } from './member.schema.js';

/** Prisma reports a unique index violation as P2002. */
function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' && error !== null && (error as { code?: unknown }).code === 'P2002'
  );
}

export class MemberService {
  private async requirePlan(planId: string): Promise<void> {
    const plan = await getPrismaClient().membershipPlan.findUnique({ where: { id: planId } });
    if (!plan) {
      throw new BadRequestError(`No membership plan with id '${planId}'`, 'PLAN_NOT_FOUND');
    }
  }

  async create(input: CreateMemberInput): Promise<MemberWithPlan> {
    if (input.planId) {
      await this.requirePlan(input.planId);
    }

    try {
      return await memberRepository.create(input);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictError(`A member with the email '${input.email}' already exists`);
      }
      throw error;
    }
  }

  async list(query: ListMembersQuery): Promise<{
    items: MemberWithPlan[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const { items, total } = await memberRepository.list(query);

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

  async getById(id: string): Promise<MemberWithPlan> {
    const member = await memberRepository.findById(id);
    if (!member) {
      throw new NotFoundError(`No member with id '${id}'`);
    }
    return member;
  }

  async update(id: string, input: UpdateMemberInput): Promise<MemberWithPlan> {
    await this.getById(id);

    if (input.planId) {
      await this.requirePlan(input.planId);
    }

    let updated: MemberWithPlan;
    try {
      updated = await memberRepository.update(id, input);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictError(`A member with the email '${input.email}' already exists`);
      }
      throw error;
    }

    // A cancelled member must not keep a running membership: the front desk
    // would otherwise still let them in on a subscription nobody is paying for.
    if (updated.status === 'CANCELLED') {
      await getPrismaClient().subscription.updateMany({
        where: { memberId: id, status: { in: ['PENDING', 'ACTIVE', 'FROZEN'] } },
        data: { status: 'CANCELLED', cancelledAt: new Date() },
      });
    }

    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.getById(id);

    // Deleting a member cascades into their subscriptions and from there into
    // every payment they made, so the revenue the gym already took changes and
    // the money records are gone. A member who has paid is set to CANCELLED
    // instead; the row and its history stay.
    const paid = await getPrismaClient().payment.count({
      where: { subscription: { memberId: id } },
    });
    if (paid > 0) {
      throw new ConflictError(
        `This member has ${paid} payment(s) on record; set them to CANCELLED instead of deleting`,
        'MEMBER_HAS_PAYMENTS'
      );
    }

    await memberRepository.delete(id);
  }
}

export const memberService = new MemberService();
