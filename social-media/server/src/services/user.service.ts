import { userRepository, UserRepository } from '../repositories/user.repository';
import { NotFoundError } from '../utils/errors';
import { UpdateProfileInput } from '../validators/user.validator';

export class UserService {
  constructor(private userRepo: UserRepository = userRepository) {}

  async getProfileByUsername(username: string) {
    const user = await this.userRepo.findByUsername(username);
    if (!user) {
      throw new NotFoundError(`User with username '${username}' not found`);
    }

    const profile = await this.userRepo.getProfileWithCounts(user.id);
    if (!profile) {
      throw new NotFoundError(`User profile not found`);
    }

    return profile;
  }

  async updateMyProfile(userId: string, input: UpdateProfileInput) {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    const updatedUser = await this.userRepo.updateProfile(userId, input);
    const { passwordHash: _, ...profile } = updatedUser;
    return profile;
  }

  async searchUsers(query: string, page: number = 1, limit: number = 10) {
    const { users, total } = await this.userRepo.searchUsers(query, page, limit);
    const totalPages = Math.ceil(total / limit) || 1;

    return {
      users,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  }
}

export const userService = new UserService();
