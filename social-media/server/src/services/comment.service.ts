import { commentRepository, CommentRepository } from '../repositories/comment.repository';
import { postRepository, PostRepository } from '../repositories/post.repository';
import { notificationRepository, NotificationRepository } from '../repositories/notification.repository';
import { NotFoundError, ForbiddenError } from '../utils/errors';
import { CreateCommentInput, UpdateCommentInput } from '../validators/comment.validator';
import { NOTIFICATION_TYPE } from '../domain/notification';
import { socketManager } from '../sockets/socketManager';

export class CommentService {
  constructor(
    private commentRepo: CommentRepository = commentRepository,
    private postRepo: PostRepository = postRepository,
    private notificationRepo: NotificationRepository = notificationRepository
  ) {}

  async createComment(postId: string, userId: string, input: CreateCommentInput) {
    const post = await this.postRepo.findById(postId);
    if (!post) {
      throw new NotFoundError('Post not found');
    }

    const comment = await this.commentRepo.createComment({
      postId,
      authorId: userId,
      content: input.content,
    });

    if (post.authorId !== userId) {
      const notification = await this.notificationRepo.createNotification({
        recipientId: post.authorId,
        actorId: userId,
        type: NOTIFICATION_TYPE.COMMENT,
        postId: post.id,
        commentId: comment.id,
      });
      socketManager.sendNotificationToUser(post.authorId, notification);
    }

    return comment;
  }

  async getPostComments(postId: string, page: number = 1, limit: number = 10) {
    const post = await this.postRepo.findById(postId);
    if (!post) {
      throw new NotFoundError('Post not found');
    }

    const { comments, total } = await this.commentRepo.getPostComments(postId, page, limit);
    const totalPages = Math.ceil(total / limit) || 1;

    return {
      comments,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  }

  async updateComment(commentId: string, userId: string, input: UpdateCommentInput) {
    const comment = await this.commentRepo.findById(commentId);
    if (!comment) {
      throw new NotFoundError('Comment not found');
    }

    if (comment.authorId !== userId) {
      throw new ForbiddenError('You can only edit your own comments');
    }

    return this.commentRepo.updateComment(commentId, input.content);
  }

  async deleteComment(commentId: string, userId: string) {
    const comment = await this.commentRepo.findById(commentId);
    if (!comment) {
      throw new NotFoundError('Comment not found');
    }

    if (comment.authorId !== userId) {
      throw new ForbiddenError('You can only delete your own comments');
    }

    await this.commentRepo.deleteComment(commentId);
    return { message: 'Comment deleted successfully' };
  }
}

export const commentService = new CommentService();
