import { ConflictError, NotFoundError } from '../../shared/errors/app-error.js';
import { getPrismaClient } from '../../infrastructure/database/prisma.js';
import { generatePlan } from './plan-generator.js';
import type { GeneratePlanInput, ListPlansQuery } from './workout-plan.schema.js';

import type { Prisma } from '@prisma/client';

const withExercises = {
  exercises: { orderBy: [{ day: 'asc' }, { position: 'asc' }] },
} satisfies Prisma.WorkoutPlanInclude;

export class WorkoutPlanService {
  async generate(input: GeneratePlanInput) {
    const prisma = getPrismaClient();

    const member = await prisma.member.findUnique({ where: { id: input.memberId } });
    if (!member) throw new NotFoundError(`No member with id '${input.memberId}'`);

    // A plan for a membership that is not running would never be trained.
    const subscription = await prisma.subscription.findFirst({
      where: { memberId: member.id, status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
    });
    if (!subscription) {
      throw new ConflictError('This member has no active subscription', 'NO_ACTIVE_SUBSCRIPTION');
    }

    const open = await prisma.workoutPlan.findFirst({
      where: { memberId: member.id, status: { in: ['DRAFT', 'APPROVED', 'ACTIVE'] } },
    });
    if (open) {
      throw new ConflictError(
        `This member already has an open plan (${open.id}, ${open.status})`,
        'PLAN_ALREADY_OPEN'
      );
    }

    const days = generatePlan(input.goal, input.daysPerWeek);
    const rows = days.flatMap((day) =>
      day.exercises.map((exercise, index) => ({
        day: day.day,
        position: index + 1,
        name: exercise.name,
        sets: exercise.sets,
        reps: exercise.reps,
      }))
    );

    return prisma.workoutPlan.create({
      data: {
        memberId: member.id,
        goal: input.goal,
        daysPerWeek: input.daysPerWeek,
        engine: 'local',
        exercises: { create: rows },
      },
      include: withExercises,
    });
  }

  async list(query: ListPlansQuery) {
    const prisma = getPrismaClient();
    const where: Record<string, unknown> = {};
    if (query.memberId) where.memberId = query.memberId;
    if (query.status) where.status = query.status;

    const [items, total] = await Promise.all([
      prisma.workoutPlan.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        include: { _count: { select: { exercises: true } } },
      }),
      prisma.workoutPlan.count({ where }),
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

  async getById(id: string) {
    const plan = await getPrismaClient().workoutPlan.findUnique({
      where: { id },
      include: withExercises,
    });
    if (!plan) throw new NotFoundError(`No workout plan with id '${id}'`);
    return plan;
  }

  async approve(id: string) {
    const plan = await this.getById(id);

    if (plan.status !== 'DRAFT') {
      throw new ConflictError(`Only a draft can be approved; this plan is ${plan.status}`);
    }

    return getPrismaClient().workoutPlan.update({
      where: { id },
      data: { status: 'APPROVED', approvedAt: new Date() },
      include: withExercises,
    });
  }
}

export const workoutPlanService = new WorkoutPlanService();
