import { postRepository, PostRepository } from '../repositories/post.repository';
import { NotFoundError, ForbiddenError } from '../utils/errors';
import { CreatePostInput, UpdatePostInput } from '../validators/post.validator';

export class PostService {
  constructor(private postRepo: PostRepository = postRepository) {}

  async createPost(userId: string, input: CreatePostInput) {
    return this.postRepo.createPost({
      authorId: userId,
      content: input.content,
      imageUrl: input.imageUrl,
    });
  }

  async getPostById(postId: string, currentUserId?: string) {
    const post = await this.postRepo.findById(postId);
    if (!post) {
      throw new NotFoundError('Post not found');
    }

    const { _count, ...rest } = post;
    const isLikedByCurrentUser = currentUserId
      ? await this.postRepo.isPostLikedByUser(postId, currentUserId)
      : false;

    return {
      ...rest,
      likeCount: _count.likes,
      commentCount: _count.comments,
      isLikedByCurrentUser,
    };
  }

  async updatePost(postId: string, userId: string, input: UpdatePostInput) {
    const post = await this.postRepo.findById(postId);
    if (!post) {
      throw new NotFoundError('Post not found');
    }

    if (post.authorId !== userId) {
      throw new ForbiddenError('You can only edit your own posts');
    }

    return this.postRepo.updatePost(postId, input);
  }

  async deletePost(postId: string, userId: string) {
    const post = await this.postRepo.findById(postId);
    if (!post) {
      throw new NotFoundError('Post not found');
    }

    if (post.authorId !== userId) {
      throw new ForbiddenError('You can only delete your own posts');
    }

    await this.postRepo.deletePost(postId);
    return { message: 'Post deleted successfully' };
  }

  async getFeed(userId: string, page: number = 1, limit: number = 10) {
    const { posts, total } = await this.postRepo.getFeedPosts(userId, page, limit);
    const totalPages = Math.ceil(total / limit) || 1;

    return {
      posts,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  }
}

export const postService = new PostService();
