/**
 * Demo data for a fresh install: `npm run seed`.
 *
 * This is a demo seed, so it clears the tables it owns before writing, and it
 * says so here rather than surprising anyone. It creates one account per role,
 * three plans, a handful of members in different states, a coach with members,
 * payments, check-ins, a workout plan and a few measurements, so the dashboard
 * has something real to count.
 */
import dotenv from 'dotenv';
import argon2 from 'argon2';
import { PrismaClient } from '@prisma/client';

dotenv.config();

const prisma = new PrismaClient({
  datasourceUrl: process.env.DATABASE_URL ?? 'file:./dev.db',
});

const DEMO_PASSWORD = process.env.SEED_PASSWORD ?? 'demo-password-123';

const DAY = 24 * 60 * 60 * 1000;
const now = new Date();
const day = (offset: number) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offset));

async function main(): Promise<void> {
  console.log('Clearing demo tables...');
  await prisma.progressMeasurement.deleteMany();
  await prisma.workoutExercise.deleteMany();
  await prisma.workoutPlan.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.checkIn.deleteMany();
  await prisma.coachAssignment.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.member.deleteMany();
  await prisma.membershipPlan.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await argon2.hash(DEMO_PASSWORD, { type: argon2.argon2id });

  const owner = await prisma.user.create({
    data: {
      email: 'owner@gym.local',
      fullName: 'Mostafa Gadallah',
      role: 'ADMIN',
      passwordHash,
    },
  });

  await prisma.user.create({
    data: { email: 'desk@gym.local', fullName: 'Front Desk', role: 'RECEPTIONIST', passwordHash },
  });

  const coach = await prisma.user.create({
    data: { email: 'coach@gym.local', fullName: 'Coach Rana', role: 'COACH', passwordHash },
  });

  const plans = await Promise.all([
    prisma.membershipPlan.create({ data: { name: 'Monthly', priceCents: 45000, durationDays: 30 } }),
    prisma.membershipPlan.create({ data: { name: 'Quarterly', priceCents: 120000, durationDays: 90 } }),
    prisma.membershipPlan.create({ data: { name: 'Annual', priceCents: 400000, durationDays: 365 } }),
  ]);

  const monthly = plans[0]!;
  const quarterly = plans[1]!;

  const members = await Promise.all([
    prisma.member.create({
      data: { fullName: 'Yara Adel', email: 'yara@example.com', phone: '+201000000001', planId: monthly.id },
    }),
    prisma.member.create({
      data: { fullName: 'Hazem Nabil', email: 'hazem@example.com', phone: '+201000000002', planId: quarterly.id },
    }),
    prisma.member.create({
      data: { fullName: 'Nour Hassan', email: 'nour@example.com', phone: '+201000000003', planId: monthly.id },
    }),
    prisma.member.create({
      data: { fullName: 'Omar Fathy', email: 'omar@example.com', status: 'PAUSED', planId: monthly.id },
    }),
    prisma.member.create({
      data: { fullName: 'Salma Ibrahim', email: 'salma@example.com', status: 'CANCELLED' },
    }),
  ]);

  const [yara, hazem, nour] = members;

  const yaraSubscription = await prisma.subscription.create({
    data: {
      memberId: yara!.id,
      planId: monthly.id,
      status: 'ACTIVE',
      startDate: day(-10),
      endDate: day(20),
    },
  });

  await prisma.subscription.create({
    data: {
      memberId: hazem!.id,
      planId: quarterly.id,
      status: 'ACTIVE',
      startDate: day(-40),
      endDate: day(5),
    },
  });

  await prisma.subscription.create({
    data: {
      memberId: nour!.id,
      planId: monthly.id,
      status: 'FROZEN',
      startDate: day(-15),
      endDate: day(15),
      frozenFrom: day(-2),
      frozenUntil: day(12),
    },
  });

  await prisma.subscription.create({
    data: {
      memberId: members[3]!.id,
      planId: monthly.id,
      status: 'EXPIRED',
      startDate: day(-60),
      endDate: day(-30),
    },
  });

  await prisma.payment.create({
    data: {
      subscriptionId: yaraSubscription.id,
      amountCents: monthly.priceCents,
      method: 'CARD',
      status: 'PAID',
      reference: 'PAY-DEMO0001',
    },
  });

  await prisma.checkIn.createMany({
    data: [
      { memberId: yara!.id, subscriptionId: yaraSubscription.id, checkedInAt: day(0) },
      { memberId: hazem!.id, checkedInAt: day(0) },
      { memberId: yara!.id, checkedInAt: day(-1) },
    ],
  });

  await prisma.coachAssignment.create({
    data: { coachId: coach.id, memberId: yara!.id, assignedAt: day(-9) },
  });

  const plan = await prisma.workoutPlan.create({
    data: {
      memberId: yara!.id,
      goal: 'STRENGTH',
      daysPerWeek: 3,
      status: 'APPROVED',
      engine: 'local',
      approvedAt: day(-8),
      exercises: {
        create: [
          { day: 1, position: 1, name: 'Back squat', sets: 5, reps: '5' },
          { day: 1, position: 2, name: 'Bench press', sets: 5, reps: '5' },
          { day: 2, position: 1, name: 'Deadlift', sets: 3, reps: '5' },
          { day: 2, position: 2, name: 'Overhead press', sets: 4, reps: '6' },
          { day: 3, position: 1, name: 'Barbell row', sets: 4, reps: '8' },
          { day: 3, position: 2, name: 'Pull-up', sets: 3, reps: '6-8' },
        ],
      },
    },
  });

  await prisma.progressMeasurement.createMany({
    data: [
      { memberId: yara!.id, weightKg: 78.5, bodyFatPct: 28, waistCm: 88, measuredAt: day(-56) },
      { memberId: yara!.id, weightKg: 75.2, bodyFatPct: 25.5, waistCm: 85, measuredAt: day(-28) },
      { memberId: yara!.id, weightKg: 73.4, bodyFatPct: 24, waistCm: 83, measuredAt: day(-3) },
    ],
  });

  console.log('Seeded:');
  console.log(`  accounts   owner@gym.local, desk@gym.local, coach@gym.local (password: ${DEMO_PASSWORD})`);
  console.log(`  plans      ${plans.map((p) => p.name).join(', ')}`);
  console.log(`  members    ${members.length}`);
  console.log(`  workout    ${plan.goal}, ${plan.daysPerWeek} days, ${plan.status}`);
  console.log(`  owner id   ${owner.id}`);
  console.log('\nSign in with POST /api/auth/login { "email": "owner@gym.local", "password": "..." }');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
