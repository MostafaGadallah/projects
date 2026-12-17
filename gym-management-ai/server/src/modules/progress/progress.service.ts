import { NotFoundError } from '../../shared/errors/app-error.js';
import { getPrismaClient } from '../../infrastructure/database/prisma.js';
import type { CreateMeasurementInput, ListMeasurementsQuery } from './progress.schema.js';

export interface Measurement {
  id: string;
  memberId: string;
  weightKg: number;
  bodyFatPct: number | null;
  waistCm: number | null;
  measuredAt: Date;
}

export interface Trend {
  metric: 'weightKg' | 'bodyFatPct' | 'waistCm';
  first: number | null;
  last: number | null;
  change: number | null;
  readings: number;
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

export class ProgressService {
  async create(input: CreateMeasurementInput): Promise<Measurement> {
    const prisma = getPrismaClient();

    const member = await prisma.member.findUnique({ where: { id: input.memberId } });
    if (!member) throw new NotFoundError(`No member with id '${input.memberId}'`);

    return prisma.progressMeasurement.create({
      data: {
        memberId: member.id,
        weightKg: input.weightKg,
        bodyFatPct: input.bodyFatPct ?? null,
        waistCm: input.waistCm ?? null,
        ...(input.measuredAt
          ? { measuredAt: new Date(`${input.measuredAt}T00:00:00.000Z`) }
          : {}),
      },
    });
  }

  async list(memberId: string, query: ListMeasurementsQuery) {
    const prisma = getPrismaClient();

    const member = await prisma.member.findUnique({ where: { id: memberId } });
    if (!member) throw new NotFoundError(`No member with id '${memberId}'`);

    const [items, total] = await Promise.all([
      prisma.progressMeasurement.findMany({
        where: { memberId },
        orderBy: { measuredAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      prisma.progressMeasurement.count({ where: { memberId } }),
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

  /**
   * First and last reading per metric, oldest to newest, so a member sees the
   * change rather than a wall of numbers. A metric that was never recorded
   * comes back null instead of a fake zero.
   */
  async trend(memberId: string): Promise<{ memberId: string; trends: Trend[] }> {
    const prisma = getPrismaClient();

    const member = await prisma.member.findUnique({ where: { id: memberId } });
    if (!member) throw new NotFoundError(`No member with id '${memberId}'`);

    const readings = await prisma.progressMeasurement.findMany({
      where: { memberId },
      orderBy: { measuredAt: 'asc' },
    });

    const trendFor = (metric: Trend['metric']): Trend => {
      const values = readings
        .map((reading) => reading[metric])
        .filter((value): value is number => value !== null && value !== undefined);

      if (values.length === 0) {
        return { metric, first: null, last: null, change: null, readings: 0 };
      }

      const first = values[0]!;
      const last = values[values.length - 1]!;
      return {
        metric,
        first: round(first),
        last: round(last),
        change: round(last - first),
        readings: values.length,
      };
    };

    return {
      memberId,
      trends: [trendFor('weightKg'), trendFor('bodyFatPct'), trendFor('waistCm')],
    };
  }
}

export const progressService = new ProgressService();
