import { Request, Response } from 'express';
import { followService, FollowService } from '../services/follow.service';
import { sendSuccess } from '../utils/response';
import { UnauthorizedError } from '../utils/errors';

export class FollowController {
  constructor(private service: FollowService = followService) {}

  followUser = async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    const targetUserId = req.params.userId as string;
    const result = await this.service.followUser(req.user.id, targetUserId);
    return sendSuccess(res, result, 200);
  };

  unfollowUser = async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    const targetUserId = req.params.userId as string;
    const result = await this.service.unfollowUser(req.user.id, targetUserId);
    return sendSuccess(res, result, 200);
  };

  getFollowers = async (req: Request, res: Response) => {
    const userId = req.params.userId as string;
    const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;

    const { followers, pagination } = await this.service.getFollowers(userId, page, limit);
    return sendSuccess(res, followers, 200, pagination);
  };

  getFollowing = async (req: Request, res: Response) => {
    const userId = req.params.userId as string;
    const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;

    const { following, pagination } = await this.service.getFollowing(userId, page, limit);
    return sendSuccess(res, following, 200, pagination);
  };
}

export const followController = new FollowController();
