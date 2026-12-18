import bcrypt from 'bcryptjs';
import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/database';

/**
 * Administrator accounts cannot be created through public signup, so the suite
 * bootstraps one the same way a deployment does: straight into the database,
 * then a normal login to get a token.
 */
export async function createAdminAndLogin(email: string, password: string, name: string) {
  const passwordHash = await bcrypt.hash(password, 10);

  await prisma.user.create({
    data: { email, passwordHash, name, role: 'ADMIN', status: 'ACTIVE' },
  });

  const login = await request(app).post('/api/auth/login').send({ email, password });
  if (login.status !== 200) {
    throw new Error(`Admin login failed: ${login.status} ${JSON.stringify(login.body)}`);
  }

  return login.body.data as { token: string; user: { id: string; role: string } };
}
