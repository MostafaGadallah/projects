import { likeRepository, LikeRepository } from '../repositories/like.repository';
import { postRepository, PostRepository } from '../repositories/post.repository';
import { notificationRepository, NotificationRepository } from '../repositories/notification.repository';
import { NotFoundError } from '../utils/errors';
import { NOTIFICATION_TYPE } from '../domain/notification';

export class LikeService {
  constructor(
    private likeRepo: LikeRepository = likeRepository,
    private postRepo: PostRepository = postRepository,
    private notificationRepo: NotificationRepository = notificationRepository
  ) {}

  async likePost(postId: string, userId: string) {
    const post = await this.postRepo.findById(postId);
    if (!post) {
      throw new NotFoundError('Post not found');
    }

    const existingLike = await this.likeRepo.findLike(postId, userId);
    if (!existingLike) {
      await this.likeRepo.addLike(postId, userId);

      // Create notification if not liking own post
      if (post.authorId !== userId) {
        await this.notificationRepo.createNotification({
          recipientId: post.authorId,
          actorId: userId,
          type: NOTIFICATION_TYPE.LIKE,
          postId: post.id,
        });
      }
    }

    const likeCount = await this.likeRepo.countLikes(postId);
    return {
      postId,
      isLiked: true,
      likeCount,
    };
  }

  async unlikePost(postId: string, userId: string) {
    const post = await this.postRepo.findById(postId);
    if (!post) {
      throw new NotFoundError('Post not found');
    }

    await this.likeRepo.removeLike(postId, userId);
    const likeCount = await this.likeRepo.countLikes(postId);

    return {
      postId,
      isLiked: false,
      likeCount,
    };
  }
}

export const likeService = new LikeService();
