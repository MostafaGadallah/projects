import { prisma } from '../config/db';

export class FollowRepository {
  async findFollow(followerId: string, followingId: string) {
    return prisma.follow.findUnique({
      where: {
        followerId_followingId: {
          followerId,
          followingId,
        },
      },
    });
  }

  async followUser(followerId: string, followingId: string) {
    // `create`, not `upsert`: a follow that arrives twice at once must be told
    // apart from the first one, or both write a "followed you" notification.
    // The unique (followerId, followingId) makes the loser fail with P2002,
    // which the service answers as already following.
    return prisma.follow.create({
      data: {
        followerId,
        followingId,
      },
    });
  }

  async unfollowUser(followerId: string, followingId: string) {
    return prisma.follow.deleteMany({
      where: {
        followerId,
        followingId,
      },
    });
  }

  async getFollowers(userId: string, page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;

    const [follows, total] = await Promise.all([
      prisma.follow.findMany({
        where: { followingId: userId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          follower: {
            select: {
              id: true,
              username: true,
              displayName: true,
              avatarUrl: true,
              bio: true,
            },
          },
        },
      }),
      prisma.follow.count({
        where: { followingId: userId },
      }),
    ]);

    return {
      followers: follows.map((f: { follower: any }) => f.follower),
      total,
    };
  }

  async getFollowing(userId: string, page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;

    const [follows, total] = await Promise.all([
      prisma.follow.findMany({
        where: { followerId: userId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          following: {
            select: {
              id: true,
              username: true,
              displayName: true,
              avatarUrl: true,
              bio: true,
            },
          },
        },
      }),
      prisma.follow.count({
        where: { followerId: userId },
      }),
    ]);

    return {
      following: follows.map((f: { following: any }) => f.following),
      total,
    };
  }
}

export const followRepository = new FollowRepository();
