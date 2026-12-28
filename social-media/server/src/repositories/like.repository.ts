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
    // `create`, not `upsert`: a double tap sends two likes at once, and only
    // the one that really created the row should notify the author. The unique
    // (postId, userId) makes the loser fail with P2002, which the service
    // answers as already liked.
    return prisma.like.create({
      data: {
        postId,
        userId,
      },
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
