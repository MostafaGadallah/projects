import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma';
import { config } from '../config/env';
import { RegisterInput, LoginInput } from '../validation/auth.validation';
import { httpError, rethrowPrisma } from '../utils/errors';

const publicUserSelect = {
  id: true,
  email: true,
  name: true,
  university: true,
  major: true,
  yearOfStudy: true,
  avatarUrl: true,
  createdAt: true,
  updatedAt: true,
};

function signToken(user: { id: string; email: string }): string {
  return jwt.sign({ userId: user.id, email: user.email }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  } as jwt.SignOptions);
}

export async function registerUser(input: RegisterInput) {
  const passwordHash = await bcrypt.hash(input.password, 10);

  try {
    const user = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
        name: input.name,
        university: input.university,
        major: input.major,
        yearOfStudy: input.yearOfStudy,
      },
      select: publicUserSelect,
    });

    return { user, token: signToken(user) };
  } catch (error) {
    return rethrowPrisma(error, 'A user with this email address already exists');
  }
}

export async function loginUser(input: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user) throw httpError(401, 'Invalid email or password');

  const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);
  if (!isPasswordValid) throw httpError(401, 'Invalid email or password');

  const { passwordHash: _passwordHash, ...safeUser } = user;
  return { user: safeUser, token: signToken(user) };
}

export async function getUserById(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: publicUserSelect });
  if (!user) throw httpError(404, 'User profile not found');
  return user;
}
