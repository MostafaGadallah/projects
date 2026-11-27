import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { userRepository } from '../repositories/user.repository';
import { BadRequestError, ConflictError, UnauthorizedError } from '../utils/errors';

const SALT_ROUNDS = 10;

export const authService = {
  register: async (data: { name: string; email: string; password: string }) => {
    const normalizedEmail = data.email.trim().toLowerCase();

    const existingUser = await userRepository.findByEmail(normalizedEmail);
    if (existingUser) {
      throw new ConflictError('User with this email already exists');
    }

    const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);

    const newUser = await userRepository.createUser({
      name: data.name.trim(),
      email: normalizedEmail,
      passwordHash,
    });

    const token = jwt.sign(
      { userId: newUser.id, email: newUser.email },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN as any }
    );

    return {
      user: newUser,
      token,
    };
  },

  login: async (data: { email: string; password: string }) => {
    const normalizedEmail = data.email.trim().toLowerCase();

    const user = await userRepository.findByEmail(normalizedEmail);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(data.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN as any }
    );

    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      avatarUrl: user.avatarUrl,
      bio: user.bio,
      createdAt: user.createdAt,
    };

    return {
      user: safeUser,
      token,
    };
  },

  getMe: async (userId: string) => {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new UnauthorizedError('User account not found');
    }
    return user;
  },

  getAllUsers: async (currentUserId: string) => {
    return userRepository.findAllExcept(currentUserId);
  },
};
