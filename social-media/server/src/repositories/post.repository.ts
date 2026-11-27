import { prisma } from '../config/db';

export class PostRepository {
  async createPost(data: { authorId: string; content: string; imageUrl?: string | null }) {
    return prisma.post.create({
      data: {
        authorId: data.authorId,
        content: data.content,
        imageUrl: data.imageUrl,
      },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
          },
        },
      },
    });
  }

  async findById(id: string) {
    return prisma.post.findUnique({
      where: { id },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
          },
        },
        _count: {
          select: {
            likes: true,
            comments: true,
          },
        },
      },
    });
  }

  async updatePost(id: string, data: { content?: string; imageUrl?: string | null }) {
    return prisma.post.update({
      where: { id },
      data,
      include: {
        author: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
          },
        },
      },
    });
  }

  async deletePost(id: string) {
    return prisma.post.delete({
      where: { id },
    });
  }

  async getFeedPosts(userId: string, page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;

    // Get following user IDs
    const following = await prisma.follow.findMany({
      where: { followerId: userId },
      select: { followingId: true },
    });

    const followedUserIds = following.map((f: { followingId: string }) => f.followingId);
    const authorIds = [...followedUserIds, userId];

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where: { authorId: { in: authorIds } },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          author: {
            select: {
              id: true,
              username: true,
              displayName: true,
              avatarUrl: true,
            },
          },
          likes: {
            where: { userId },
            select: { userId: true },
          },
          _count: {
            select: {
              likes: true,
              comments: true,
            },
          },
        },
      }),
      prisma.post.count({
        where: { authorId: { in: authorIds } },
      }),
    ]);

    const formattedPosts = posts.map((post: { likes: any[]; _count: { likes: number; comments: number }; [key: string]: any }) => {
      const { likes, _count, ...rest } = post;
      return {
        ...rest,
        likeCount: _count.likes,
        commentCount: _count.comments,
        isLikedByCurrentUser: likes.length > 0,
      };
    });

    return { posts: formattedPosts, total };
  }

  async isPostLikedByUser(postId: string, userId: string): Promise<boolean> {
    const like = await prisma.like.findUnique({
      where: {
        postId_userId: {
          postId,
          userId,
        },
      },
    });
    return !!like;
  }
}

export const postRepository = new PostRepository();
