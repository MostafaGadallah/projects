import { PrismaClient } from '@prisma/client';

const passwords = ['postgres', 'admin', 'root', '123456', 'password', '1234', 'masterkey', 'mostafa', 'ecommerce'];

async function testConnection() {
  for (const password of passwords) {
    const dbUrl = `postgresql://postgres:${encodeURIComponent(password)}@localhost:5432/postgres?schema=public`;
    const prisma = new PrismaClient({
      datasources: {
        db: {
          url: dbUrl,
        },
      },
    });
    try {
      await prisma.$connect();
      console.log(`SUCCESS! Password for user 'postgres' is: "${password}"`);
      await prisma.$disconnect();
      return password;
    } catch (err: any) {
      await prisma.$disconnect().catch(() => {});
    }
  }
  console.log('Could not connect with common passwords.');
}

testConnection();
