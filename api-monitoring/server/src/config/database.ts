import { PrismaClient } from '@prisma/client';

const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma || new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export const verifyDatabaseConnection = async (): Promise<boolean> => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    console.log('✅ Database connected successfully');
    return true;
  } catch (error) {
    console.warn(
      '⚠️ Database connection failed. Database may be offline or URL is invalid.'
    );
    if (error instanceof Error) {
      console.warn(`   Reason: ${error.message}`);
    }
    return false;
  }
};
