import { prisma } from '../config/db';

export class LikeRepository {
  async findLike(postId: string, userId: string) {
    return prisma.like.findUnique({
      where: {
        postId_userId: {
          postId,
          userId,
        },
      },
    });
  }

  async addLike(postId: string, userId: string) {
    return prisma.like.upsert({
      where: {
        postId_userId: {
          postId,
          userId,
        },
      },
      create: {
        postId,
        userId,
      },
      update: {},
    });
  }

  async removeLike(postId: string, userId: string) {
    return prisma.like.deleteMany({
      where: {
        postId,
        userId,
      },
    });
  }

  async countLikes(postId: string): Promise<number> {
    return prisma.like.count({
      where: { postId },
    });
  }
}

export const likeRepository = new LikeRepository();
