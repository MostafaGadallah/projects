import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '@prisma/client';
import { env } from '../config/env';
import { userRepository, UserRepository } from '../repositories/user.repository';
import { ApiError } from '../utils/apiError';

const SALT_ROUNDS = 10;
const MIN_PASSWORD_LENGTH = 8;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface PublicUser {
  id: string;
  email: string;
  createdAt: Date;
}

export interface AuthResult {
  user: PublicUser;
  token: string;
}

function toPublicUser(user: User): PublicUser {
  return { id: user.id, email: user.email, createdAt: user.createdAt };
}

function signToken(user: User): string {
  return jwt.sign({ sub: user.id, email: user.email }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  } as jwt.SignOptions);
}

/** Prisma reports a unique index violation as P2002. */
function isUniqueConstraintError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: unknown }).code === 'P2002';
}

export class AuthService {
  constructor(private repo: UserRepository = userRepository) {}

  async register(email: string, password: string): Promise<AuthResult> {
    const normalised = email.trim().toLowerCase();

    if (!EMAIL_PATTERN.test(normalised)) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'email must be a valid address');
    }
    if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
      throw new ApiError(400, 'VALIDATION_ERROR', `password must be at least ${MIN_PASSWORD_LENGTH} characters`);
    }

    // A plain duplicate is the common case; the catch below still covers a race.
    if (await this.repo.findByEmail(normalised)) {
      throw new ApiError(409, 'EMAIL_TAKEN', 'An account with that email already exists');
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    try {
      const user = await this.repo.create({ email: normalised, passwordHash });
      return { user: toPublicUser(user), token: signToken(user) };
    } catch (error) {
      // The unique index decides, not the lookup above it: two sign-ups can race.
      if (isUniqueConstraintError(error)) {
        throw new ApiError(409, 'EMAIL_TAKEN', 'An account with that email already exists');
      }
      throw error;
    }
  }

  async login(email: string, password: string): Promise<AuthResult> {
    const normalised = String(email ?? '').trim().toLowerCase();
    const user = await this.repo.findByEmail(normalised);

    // The same answer for an unknown address and a wrong password.
    const hash = user?.passwordHash ?? '$2a$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidinv';
    const matches = typeof password === 'string' && password !== '' ? await bcrypt.compare(password, hash) : false;

    if (!user || !matches) {
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect');
    }

    return { user: toPublicUser(user), token: signToken(user) };
  }

  async getById(id: string): Promise<PublicUser> {
    const user = await this.repo.findById(id);
    if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'No account with that id');
    return toPublicUser(user);
  }
}

export const authService = new AuthService();
