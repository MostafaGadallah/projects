import { likeRepository, LikeRepository } from '../repositories/like.repository';
import { postRepository, PostRepository } from '../repositories/post.repository';
import { notificationRepository, NotificationRepository } from '../repositories/notification.repository';
import { NotFoundError } from '../utils/errors';
import { NOTIFICATION_TYPE } from '../domain/notification';
import { socketManager } from '../sockets/socketManager';
import { isUniqueViolation } from '../utils/prismaErrors';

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
      // A double tap sends two likes at once, and both can get past the check
      // above. (postId, userId) is unique, so the loser is answered as an
      // already-liked post instead of a 500.
      const added = await this.likeRepo
        .addLike(postId, userId)
        .then(() => true)
        .catch((error: unknown) => {
          if (isUniqueViolation(error)) return false;
          throw error;
        });

      // Create notification if not liking own post
      if (added && post.authorId !== userId) {
        const notification = await this.notificationRepo.createNotification({
          recipientId: post.authorId,
          actorId: userId,
          type: NOTIFICATION_TYPE.LIKE,
          postId: post.id,
        });
        // Stored and delivered: the row alone left the client to find it on its
        // next fetch, which is not what a realtime notification means.
        socketManager.sendNotificationToUser(post.authorId, notification);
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
