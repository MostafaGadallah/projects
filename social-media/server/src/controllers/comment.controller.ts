import { Request, Response } from 'express';
import { commentService, CommentService } from '../services/comment.service';
import { sendSuccess } from '../utils/response';
import { UnauthorizedError } from '../utils/errors';

export class CommentController {
  constructor(private service: CommentService = commentService) {}

  createComment = async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    const postId = req.params.postId as string;
    const comment = await this.service.createComment(postId, req.user.id, req.body);
    return sendSuccess(res, comment, 201);
  };

  getComments = async (req: Request, res: Response) => {
    const postId = req.params.postId as string;
    const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;

    const { comments, pagination } = await this.service.getPostComments(postId, page, limit);
    return sendSuccess(res, comments, 200, pagination);
  };

  updateComment = async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    const commentId = req.params.id as string;
    const comment = await this.service.updateComment(commentId, req.user.id, req.body);
    return sendSuccess(res, comment, 200);
  };

  deleteComment = async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    const commentId = req.params.id as string;
    const result = await this.service.deleteComment(commentId, req.user.id);
    return sendSuccess(res, result, 200);
  };
}

export const commentController = new CommentController();
