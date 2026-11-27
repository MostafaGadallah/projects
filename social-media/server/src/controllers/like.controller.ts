import { Request, Response } from 'express';
import { likeService, LikeService } from '../services/like.service';
import { sendSuccess } from '../utils/response';
import { UnauthorizedError } from '../utils/errors';

export class LikeController {
  constructor(private service: LikeService = likeService) {}

  likePost = async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    const postId = req.params.postId as string;
    const result = await this.service.likePost(postId, req.user.id);
    return sendSuccess(res, result, 200);
  };

  unlikePost = async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    const postId = req.params.postId as string;
    const result = await this.service.unlikePost(postId, req.user.id);
    return sendSuccess(res, result, 200);
  };
}

export const likeController = new LikeController();
