import { BadRequestError, ConflictError, NotFoundError } from '../../shared/errors/app-error.js';
import { getPrismaClient } from '../../infrastructure/database/prisma.js';
import { UserRole } from '../../shared/constants/index.js';
import type { AssignCoachInput, ListAssignmentsQuery } from './coach.schema.js';

export interface AssignmentRecord {
  id: string;
  coachId: string;
  memberId: string;
  assignedAt: Date;
  endedAt: Date | null;
  coach?: { id: string; fullName: string };
  member?: { id: string; fullName: string };
}

const withNames = {
  coach: { select: { id: true, fullName: true } },
  member: { select: { id: true, fullName: true } },
};

export class CoachService {
  async assign(input: AssignCoachInput): Promise<AssignmentRecord> {
    const prisma = getPrismaClient();

    const [coach, member] = await Promise.all([
      prisma.user.findUnique({ where: { id: input.coachId } }),
      prisma.member.findUnique({ where: { id: input.memberId } }),
    ]);

    if (!member) throw new NotFoundError(`No member with id '${input.memberId}'`);
    if (!coach) throw new NotFoundError(`No account with id '${input.coachId}'`);

    // A receptionist account is not a coach: the role is what makes an account
    // able to hold members, and a typo in an id must not silently create one.
    if (coach.role !== UserRole.COACH) {
      throw new BadRequestError(
        `The account '${coach.fullName}' has the role ${coach.role}, not COACH`,
        'COACH_ROLE_REQUIRED'
      );
    }

    const open = await prisma.coachAssignment.findFirst({
      where: { memberId: member.id, endedAt: null },
    });
    if (open) {
      throw new ConflictError(
        `This member is already assigned to coach '${open.coachId}'`,
        'ALREADY_ASSIGNED'
      );
    }

    return prisma.coachAssignment.create({
      data: { coachId: coach.id, memberId: member.id },
      include: withNames,
    });
  }

  async list(query: ListAssignmentsQuery): Promise<{
    items: AssignmentRecord[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const prisma = getPrismaClient();
    const where: Record<string, unknown> = {};
    if (query.coachId) where.coachId = query.coachId;
    if (query.memberId) where.memberId = query.memberId;
    if (query.active === 'true') where.endedAt = null;
    if (query.active === 'false') where.endedAt = { not: null };

    const [items, total] = await Promise.all([
      prisma.coachAssignment.findMany({
        where,
        include: withNames,
        orderBy: { assignedAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.coachAssignment.count({ where }),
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

  /** Ends an assignment. The row stays so the history is not lost. */
  async end(id: string): Promise<AssignmentRecord> {
    const prisma = getPrismaClient();
    const assignment = await prisma.coachAssignment.findUnique({ where: { id } });

    if (!assignment) throw new NotFoundError(`No assignment with id '${id}'`);
    if (assignment.endedAt) {
      throw new ConflictError('This assignment has already ended');
    }

    return prisma.coachAssignment.update({
      where: { id },
      data: { endedAt: new Date() },
      include: withNames,
    });
  }
}

export const coachService = new CoachService();
