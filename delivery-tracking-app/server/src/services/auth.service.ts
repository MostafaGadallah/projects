import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/database';
import { env } from '../config/env';
import { LoginInput } from '../validators/auth.validator';
import { ConflictError, UnauthorizedError, NotFoundError, BadRequestError } from '../utils/errors';
import { UserPayload, UserRole } from '../types';

export class AuthService {
  static async register(
    input: {
      email: string;
      password: string;
      name: string;
      phone?: string;
      role?: UserRole;
    },
    options: { allowAdminRole?: boolean } = {}
  ) {
    if (input.role === 'ADMIN' && !options.allowAdminRole) {
      throw new BadRequestError('Administrator accounts cannot be created from public signup');
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
    });

    if (existingUser) {
      throw new ConflictError('Email is already registered');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(input.password, salt);
    const role: UserRole = input.role || 'CUSTOMER';

    const user = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          email: input.email.toLowerCase(),
          passwordHash,
          name: input.name,
          phone: input.phone || null,
          role,
          status: 'ACTIVE',
        },
      });

      if (role === 'DRIVER') {
        await tx.driverProfile.create({
          data: {
            userId: newUser.id,
            availabilityStatus: 'OFFLINE',
          },
        });
      }

      await tx.activityLog.create({
        data: {
          userId: newUser.id,
          action: 'USER_REGISTERED',
          details: `Registered account with role ${role}`,
        },
      });

      return newUser;
    });

    const token = this.generateToken({
      userId: user.id,
      email: user.email,
      role: user.role as UserRole,
    });

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role as UserRole,
        status: user.status,
        createdAt: user.createdAt,
      },
    };
  }

  static async login(input: LoginInput) {
    const user = await prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
      include: { driverProfile: true },
    });

    if (!user) {
      throw new UnauthorizedError('Invalid credentials');
    }

    if (user.status !== 'ACTIVE') {
      throw new UnauthorizedError('Your account has been deactivated');
    }

    const isMatch = await bcrypt.compare(input.password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedError('Invalid credentials');
    }

    await prisma.activityLog.create({
      data: {
        userId: user.id,
        action: 'USER_LOGIN',
        details: 'User logged in successfully',
      },
    });

    const token = this.generateToken({
      userId: user.id,
      email: user.email,
      role: user.role as UserRole,
    });

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role as UserRole,
        status: user.status,
        driverProfile: user.driverProfile || null,
        createdAt: user.createdAt,
      },
    };
  }

  static async getCurrentUser(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        addresses: true,
        driverProfile: true,
      },
    });

    if (!user) {
      throw new NotFoundError('User profile not found');
    }

    return user;
  }

  private static generateToken(payload: UserPayload): string {
    return jwt.sign(payload, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRES_IN as any,
    });
  }
}
