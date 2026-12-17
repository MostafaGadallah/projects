import { Request, Response } from 'express';
import { userService, UserService } from '../services/user.service';
import { sendSuccess } from '../utils/response';
import { UnauthorizedError } from '../utils/errors';
import { readPagination } from '../utils/pagination';

export class UserController {
  constructor(private service: UserService = userService) {}

  getProfile = async (req: Request, res: Response) => {
    const username = req.params.username as string;
    const profile = await this.service.getProfileByUsername(username);
    return sendSuccess(res, profile, 200);
  };

  updateProfile = async (req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    const updated = await this.service.updateMyProfile(req.user.id, req.body);
    return sendSuccess(res, updated, 200);
  };

  searchUsers = async (req: Request, res: Response) => {
    const q = req.query.q as string;
    const { page, limit } = readPagination(req.query as Record<string, unknown>);

    const { users, pagination } = await this.service.searchUsers(q, page, limit);
    return sendSuccess(res, users, 200, pagination);
  };
}

export const userController = new UserController();
