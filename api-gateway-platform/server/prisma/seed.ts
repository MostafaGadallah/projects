import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

import dotenv from 'dotenv';

// `npm run seed` has to work on a fresh clone with no .env, so it takes the same
// local SQLite fallback as the dev server before the client is created.
dotenv.config();
if (!process.env.DATABASE_URL && process.env.NODE_ENV !== 'production') {
  process.env.DATABASE_URL = 'file:./dev.db';
}

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Clean existing data
  await prisma.apiRequestLog.deleteMany();
  await prisma.apiKey.deleteMany();
  await prisma.rateLimitPolicy.deleteMany();
  await prisma.apiProject.deleteMany();
  await prisma.user.deleteMany();
  await prisma.demoProduct.deleteMany();
  await prisma.demoUser.deleteMany();
  await prisma.demoOrder.deleteMany();

  // Hash seed passwords
  const passwordHash = await bcrypt.hash('Password123!', 10);

  // 1. Create Admin User
  const adminUser = await prisma.user.create({
    data: {
      name: 'System Administrator',
      email: 'admin@gateway.local',
      passwordHash,
      role: 'ADMIN',
      status: 'ACTIVE',
    },
  });
  console.log(`✅ Admin user created: ${adminUser.email} (ID: ${adminUser.id})`);

  // 2. Create Developer User A
  const devUser = await prisma.user.create({
    data: {
      name: 'Alex Developer',
      email: 'alex@developer.local',
      passwordHash,
      role: 'DEVELOPER',
      status: 'ACTIVE',
    },
  });
  console.log(`✅ Developer user created: ${devUser.email} (ID: ${devUser.id})`);

  // 3. Create Developer User B (For testing cross-tenant isolation)
  const devUserB = await prisma.user.create({
    data: {
      name: 'Bob Developer',
      email: 'bob@developer.local',
      passwordHash,
      role: 'DEVELOPER',
      status: 'ACTIVE',
    },
  });
  console.log(`✅ Developer B user created: ${devUserB.email} (ID: ${devUserB.id})`);

  // 4. Create ApiProject for Alex
  const project = await prisma.apiProject.create({
    data: {
      name: 'Weather & Environment API',
      description: 'Real-time weather data and forecasting gateway project',
      ownerId: devUser.id,
      status: 'ACTIVE',
      rateLimitPolicy: {
        create: {
          requestsPerWindow: 100,
          windowSeconds: 60,
          enabled: true,
        },
      },
    },
    include: { rateLimitPolicy: true },
  });
  console.log(`✅ ApiProject created: "${project.name}" (ID: ${project.id})`);

  // 5. Generate Seed API Key dynamically
  const rawKeySecret = `sk_live_${crypto.randomBytes(24).toString('hex')}`;
  const keyPrefix = rawKeySecret.substring(0, 12);
  const keyHash = crypto.createHash('sha256').update(rawKeySecret).digest('hex');

  const apiKey = await prisma.apiKey.create({
    data: {
      projectId: project.id,
      name: 'Development Mobile Key',
      keyPrefix,
      keyHash,
      status: 'ACTIVE',
    },
  });

  console.log(`✅ API Key created for project: ${apiKey.name}`);
  console.log(`🔑 DEV API KEY (Save this for testing!): ${rawKeySecret}`);

  // 6. Seed Demo Upstream Resources
  const p1 = await prisma.demoProduct.create({
    data: { name: 'Smart IoT Thermometer', description: 'Precision temperature sensor', price: 29.99, category: 'Sensors', stock: 150 },
  });
  const p2 = await prisma.demoProduct.create({
    data: { name: 'Barometric Station', description: 'Atmospheric pressure monitor', price: 89.50, category: 'Hardware', stock: 45 },
  });

  const u1 = await prisma.demoUser.create({
    data: { name: 'Dr. Sarah Connor', email: 'sarah@climate.org', department: 'Research' },
  });

  await prisma.demoOrder.create({
    data: { userId: u1.id, totalAmount: 149.49, status: 'COMPLETED' },
  });

  console.log(`✅ Demo products & users seeded.`);
  console.log(`🎉 Database seed finished successfully!`);
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
