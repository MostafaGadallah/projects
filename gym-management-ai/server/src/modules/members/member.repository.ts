import type { Member, Prisma } from '@prisma/client';
import { getPrismaClient } from '../../infrastructure/database/prisma.js';
import type { CreateMemberInput, ListMembersQuery, UpdateMemberInput } from './member.schema.js';

const memberWithPlan = {
  plan: { select: { id: true, name: true, priceCents: true, durationDays: true } },
} satisfies Prisma.MemberInclude;

export type MemberWithPlan = Prisma.MemberGetPayload<{ include: typeof memberWithPlan }>;

function whereFor(query: ListMembersQuery): Prisma.MemberWhereInput {
  const where: Prisma.MemberWhereInput = {};
  if (query.status) where.status = query.status;
  if (query.planId) where.planId = query.planId;
  if (query.search) {
    where.OR = [
      { fullName: { contains: query.search } },
      { email: { contains: query.search } },
      { phone: { contains: query.search } },
    ];
  }
  return where;
}

export class MemberRepository {
  async create(data: CreateMemberInput): Promise<MemberWithPlan> {
    return getPrismaClient().member.create({
      data: {
        fullName: data.fullName,
        email: data.email,
        phone: data.phone ?? null,
        status: data.status,
        planId: data.planId ?? null,
      },
      include: memberWithPlan,
    });
  }

  async list(
    query: ListMembersQuery
  ): Promise<{ items: MemberWithPlan[]; total: number }> {
    const prisma = getPrismaClient();
    const where = whereFor(query);
    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      prisma.member.findMany({
        where,
        include: memberWithPlan,
        orderBy: { joinedAt: 'desc' },
        skip,
        take: query.limit,
      }),
      prisma.member.count({ where }),
    ]);

    return { items, total };
  }

  async findById(id: string): Promise<MemberWithPlan | null> {
    return getPrismaClient().member.findUnique({ where: { id }, include: memberWithPlan });
  }

  async findByEmail(email: string): Promise<Member | null> {
    return getPrismaClient().member.findUnique({ where: { email } });
  }

  async update(id: string, data: UpdateMemberInput): Promise<MemberWithPlan> {
    const payload: Prisma.MemberUpdateInput = {};
    if (data.fullName !== undefined) payload.fullName = data.fullName;
    if (data.email !== undefined) payload.email = data.email;
    if (data.phone !== undefined) payload.phone = data.phone;
    if (data.status !== undefined) payload.status = data.status;
    if (data.planId !== undefined) {
      payload.plan = data.planId === null ? { disconnect: true } : { connect: { id: data.planId } };
    }

    return getPrismaClient().member.update({
      where: { id },
      data: payload,
      include: memberWithPlan,
    });
  }

  async delete(id: string): Promise<void> {
    await getPrismaClient().member.delete({ where: { id } });
  }
}

export const memberRepository = new MemberRepository();
