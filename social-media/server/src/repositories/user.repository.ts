import { prisma } from '../config/db';

export class UserRepository {
  async findByEmail(email: string) {
    return prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
  }

  async findByUsername(username: string) {
    return prisma.user.findUnique({
      where: { username: username.toLowerCase() },
    });
  }

  async findById(id: string) {
    return prisma.user.findUnique({
      where: { id },
    });
  }

  async createUser(data: {
    email: string;
    username: string;
    passwordHash: string;
    displayName: string;
  }) {
    return prisma.user.create({
      data: {
        email: data.email.toLowerCase(),
        username: data.username.toLowerCase(),
        passwordHash: data.passwordHash,
        displayName: data.displayName,
      },
    });
  }

  async updateProfile(
    userId: string,
    data: { displayName?: string; bio?: string | null; avatarUrl?: string | null }
  ) {
    return prisma.user.update({
      where: { id: userId },
      data,
    });
  }

  async searchUsers(query: string, page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;
    const lowerQuery = query.toLowerCase();

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where: {
          OR: [
            { username: { contains: lowerQuery, mode: 'insensitive' } },
            { displayName: { contains: lowerQuery, mode: 'insensitive' } },
          ],
        },
        select: {
          id: true,
          username: true,
          displayName: true,
          avatarUrl: true,
          bio: true,
          createdAt: true,
        },
        skip,
        take: limit,
        orderBy: { username: 'asc' },
      }),
      prisma.user.count({
        where: {
          OR: [
            { username: { contains: lowerQuery, mode: 'insensitive' } },
            { displayName: { contains: lowerQuery, mode: 'insensitive' } },
          ],
        },
      }),
    ]);

    return { users, total };
  }

  async getProfileWithCounts(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        bio: true,
        createdAt: true,
        _count: {
          select: {
            followers: true,
            following: true,
            posts: true,
          },
        },
      },
    });

    if (!user) return null;

    const { _count, ...rest } = user;
    return {
      ...rest,
      followersCount: _count.followers,
      followingCount: _count.following,
      postsCount: _count.posts,
    };
  }
}

export const userRepository = new UserRepository();
