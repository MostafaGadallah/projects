import { followRepository, FollowRepository } from '../repositories/follow.repository';
import { userRepository, UserRepository } from '../repositories/user.repository';
import { notificationRepository, NotificationRepository } from '../repositories/notification.repository';
import { NotFoundError, BadRequestError } from '../utils/errors';
import { NOTIFICATION_TYPE } from '../domain/notification';
import { socketManager } from '../sockets/socketManager';

export class FollowService {
  constructor(
    private followRepo: FollowRepository = followRepository,
    private userRepo: UserRepository = userRepository,
    private notificationRepo: NotificationRepository = notificationRepository
  ) {}

  async followUser(followerId: string, followingId: string) {
    if (followerId === followingId) {
      throw new BadRequestError('You cannot follow yourself');
    }

    const targetUser = await this.userRepo.findById(followingId);
    if (!targetUser) {
      throw new NotFoundError('User to follow not found');
    }

    const existingFollow = await this.followRepo.findFollow(followerId, followingId);
    if (!existingFollow) {
      await this.followRepo.followUser(followerId, followingId);
      const notification = await this.notificationRepo.createNotification({
        recipientId: followingId,
        actorId: followerId,
        type: NOTIFICATION_TYPE.FOLLOW,
      });
      socketManager.sendNotificationToUser(followingId, notification);
    }

    return {
      userId: followingId,
      isFollowing: true,
    };
  }

  async unfollowUser(followerId: string, followingId: string) {
    const targetUser = await this.userRepo.findById(followingId);
    if (!targetUser) {
      throw new NotFoundError('User to unfollow not found');
    }

    await this.followRepo.unfollowUser(followerId, followingId);
    return {
      userId: followingId,
      isFollowing: false,
    };
  }

  async getFollowers(userId: string, page: number = 1, limit: number = 10) {
    const targetUser = await this.userRepo.findById(userId);
    if (!targetUser) {
      throw new NotFoundError('User not found');
    }

    const { followers, total } = await this.followRepo.getFollowers(userId, page, limit);
    const totalPages = Math.ceil(total / limit) || 1;

    return {
      followers,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  }

  async getFollowing(userId: string, page: number = 1, limit: number = 10) {
    const targetUser = await this.userRepo.findById(userId);
    if (!targetUser) {
      throw new NotFoundError('User not found');
    }

    const { following, total } = await this.followRepo.getFollowing(userId, page, limit);
    const totalPages = Math.ceil(total / limit) || 1;

    return {
      following,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  }
}

export const followService = new FollowService();
