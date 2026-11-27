import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma';
import { config } from '../config/env';
import { RegisterInput, LoginInput } from '../validation/auth.validation';
import { CustomError } from '../middleware/errorHandler';

// Fallback in-memory store if PostgreSQL is offline during development
export const mockUserStore = new Map<string, any>();

export async function registerUser(input: RegisterInput) {
  const hashedPassword = await bcrypt.hash(input.password, 10);

  let existingUser = null;
  try {
    existingUser = await prisma.user.findUnique({ where: { email: input.email } });
  } catch (error) {
    existingUser = Array.from(mockUserStore.values()).find((u) => u.email === input.email);
  }

  if (!existingUser) {
    existingUser = Array.from(mockUserStore.values()).find((u) => u.email === input.email);
  }

  if (existingUser) {
    const error: CustomError = new Error('A user with this email address already exists');
    error.statusCode = 409;
    throw error;
  }

  let user: any = null;
  try {
    user = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash: hashedPassword,
        name: input.name,
        university: input.university,
        major: input.major,
        yearOfStudy: input.yearOfStudy,
      },
    });
  } catch (dbError) {
    const newId = `user_${Date.now()}`;
    user = {
      id: newId,
      email: input.email,
      passwordHash: hashedPassword,
      name: input.name,
      university: input.university || null,
      major: input.major || null,
      yearOfStudy: input.yearOfStudy || null,
      avatarUrl: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    mockUserStore.set(newId, user);
  }

  const token = jwt.sign(
    { userId: user.id, email: user.email },
    config.jwtSecret,
    { expiresIn: '7d' }
  );

  const { passwordHash: _, ...safeUser } = user;
  return { user: safeUser, token };
}

export async function loginUser(input: LoginInput) {
  let user: any = null;
  try {
    user = await prisma.user.findUnique({ where: { email: input.email } });
  } catch (error) {
    user = null;
  }

  if (!user) {
    user = Array.from(mockUserStore.values()).find((u) => u.email === input.email);
  }

  if (!user) {
    const error: CustomError = new Error('Invalid email or password');
    error.statusCode = 401;
    throw error;
  }

  const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);
  if (!isPasswordValid) {
    const error: CustomError = new Error('Invalid email or password');
    error.statusCode = 401;
    throw error;
  }

  const token = jwt.sign(
    { userId: user.id, email: user.email },
    config.jwtSecret,
    { expiresIn: '7d' }
  );

  const { passwordHash: _, ...safeUser } = user;
  return { user: safeUser, token };
}

export async function getUserById(userId: string) {
  let user: any = null;
  try {
    user = await prisma.user.findUnique({ where: { id: userId } });
  } catch (error) {
    user = null;
  }

  if (!user) {
    user = mockUserStore.get(userId);
  }

  if (!user) {
    const error: CustomError = new Error('User profile not found');
    error.statusCode = 404;
    throw error;
  }

  const { passwordHash: _, ...safeUser } = user;
  return safeUser;
}
