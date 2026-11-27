import { Request, Response } from 'express';
import { postService, PostService } from '../services/post.service';
import { sendSuccess } from '../utils/response';
import { UnauthorizedError } from '../utils/errors';

export class PostController {
  constructor(private service: PostService = postService) {}

  createPost = async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    const post = await this.service.createPost(req.user.id, req.body);
    return sendSuccess(res, post, 201);
  };

  getPost = async (req: Request, res: Response) => {
    const postId = req.params.id as string;
    const currentUserId = req.user?.id;
    const post = await this.service.getPostById(postId, currentUserId);
    return sendSuccess(res, post, 200);
  };

  updatePost = async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    const postId = req.params.id as string;
    const post = await this.service.updatePost(postId, req.user.id, req.body);
    return sendSuccess(res, post, 200);
  };

  deletePost = async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    const postId = req.params.id as string;
    const result = await this.service.deletePost(postId, req.user.id);
    return sendSuccess(res, result, 200);
  };

  getFeed = async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;

    const { posts, pagination } = await this.service.getFeed(req.user.id, page, limit);
    return sendSuccess(res, posts, 200, pagination);
  };
}

export const postController = new PostController();
