import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import type { User } from '@prisma/client';
import { getEnv } from '../../config/env.js';
import { getPrismaClient } from '../../infrastructure/database/prisma.js';
import {
  ConflictError,
  ForbiddenError,
  TooManyRequestsError,
  UnauthorizedError,
} from '../../shared/errors/app-error.js';
import { clearFailures, recordFailure, throttleWaitSeconds } from './login-throttle.js';
import type { JwtPayload } from '../../shared/types/index.js';
import { UserRole } from '../../shared/constants/index.js';
import type { LoginInput, RegisterInput } from './auth.schema.js';

/** The shape a client sees. The password hash never leaves the server. */
export interface PublicUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
}

function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role as UserRole,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' && error !== null && (error as { code?: unknown }).code === 'P2002'
  );
}

export class AuthService {
  async register(input: RegisterInput): Promise<PublicUser> {
    const prisma = getPrismaClient();

    // The first account on an empty install owns the gym and is an admin;
    // everyone after that is a receptionist until an admin changes the role.
    // A caller cannot ask for a role, so nobody can mint an admin by signing up.
    const role = (await prisma.user.count()) === 0 ? UserRole.ADMIN : UserRole.RECEPTIONIST;

    try {
      const user = await prisma.user.create({
        data: {
          email: input.email,
          fullName: input.fullName,
          role,
          passwordHash: await argon2.hash(input.password, { type: argon2.argon2id }),
        },
      });
      return toPublicUser(user);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictError(`An account with the email '${input.email}' already exists`);
      }
      throw error;
    }
  }

  async login(
    input: LoginInput,
    ip?: string
  ): Promise<{ token: string; user: PublicUser }> {
    const key = `${input.email.toLowerCase()}|${ip ?? 'unknown'}`;
    const waitSeconds = throttleWaitSeconds(key);
    if (waitSeconds > 0) {
      throw new TooManyRequestsError(
        `Too many failed sign-in attempts. Try again in ${Math.ceil(waitSeconds / 60)} minute(s).`,
        'TOO_MANY_ATTEMPTS',
        { retryAfterSeconds: waitSeconds }
      );
    }

    const user = await getPrismaClient().user.findUnique({ where: { email: input.email } });

    // The same message for an unknown email and a wrong password: a different
    // one would tell a caller which addresses have accounts here.
    const passwordMatches = user
      ? await argon2.verify(user.passwordHash, input.password)
      : false;

    if (!user || !passwordMatches) {
      recordFailure(key);
      throw new UnauthorizedError('Email or password is incorrect', 'INVALID_CREDENTIALS');
    }

    clearFailures(key);

    if (!user.isActive) {
      throw new ForbiddenError('This account has been deactivated', 'ACCOUNT_INACTIVE');
    }

    return { token: this.issueAccessToken(user), user: toPublicUser(user) };
  }

  async getById(id: string): Promise<PublicUser> {
    const user = await getPrismaClient().user.findUnique({ where: { id } });
    if (!user) {
      throw new UnauthorizedError('The account in this token no longer exists', 'ACCOUNT_GONE');
    }
    return toPublicUser(user);
  }

  async listUsers(): Promise<PublicUser[]> {
    const users = await getPrismaClient().user.findMany({ orderBy: { createdAt: 'asc' } });
    return users.map(toPublicUser);
  }

  private issueAccessToken(user: User): string {
    const payload: JwtPayload = {
      userId: user.id,
      email: user.email,
      role: user.role as UserRole,
    };
    const env = getEnv();
    return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
      expiresIn: env.JWT_ACCESS_EXPIRY as jwt.SignOptions['expiresIn'],
    });
  }
}

export const authService = new AuthService();
