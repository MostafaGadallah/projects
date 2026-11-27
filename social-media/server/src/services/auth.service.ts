import { userRepository, UserRepository } from '../repositories/user.repository';
import { hashPassword, comparePassword } from '../utils/password';
import { signToken } from '../utils/jwt';
import { ConflictError, UnauthorizedError, NotFoundError } from '../utils/errors';
import { RegisterInput, LoginInput } from '../validators/auth.validator';

export class AuthService {
  constructor(private userRepo: UserRepository = userRepository) {}

  async register(input: RegisterInput) {
    const existingEmail = await this.userRepo.findByEmail(input.email);
    if (existingEmail) {
      throw new ConflictError('Email is already in use');
    }

    const existingUsername = await this.userRepo.findByUsername(input.username);
    if (existingUsername) {
      throw new ConflictError('Username is already taken');
    }

    const passwordHash = await hashPassword(input.password);
    const user = await this.userRepo.createUser({
      email: input.email,
      username: input.username,
      passwordHash,
      displayName: input.displayName,
    });

    const token = signToken({
      id: user.id,
      email: user.email,
      username: user.username,
    });

    const { passwordHash: _, ...userWithoutPassword } = user;

    return {
      user: userWithoutPassword,
      token,
    };
  }

  async login(input: LoginInput) {
    const loginIdentifier = input.login.toLowerCase();
    
    // Check by email or username
    let user = await this.userRepo.findByEmail(loginIdentifier);
    if (!user) {
      user = await this.userRepo.findByUsername(loginIdentifier);
    }

    if (!user) {
      throw new UnauthorizedError('Invalid credentials');
    }

    const isPasswordValid = await comparePassword(input.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid credentials');
    }

    const token = signToken({
      id: user.id,
      email: user.email,
      username: user.username,
    });

    const { passwordHash: _, ...userWithoutPassword } = user;

    return {
      user: userWithoutPassword,
      token,
    };
  }

  async me(userId: string) {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw new NotFoundError('User profile not found');
    }

    const { passwordHash: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }
}

export const authService = new AuthService();
