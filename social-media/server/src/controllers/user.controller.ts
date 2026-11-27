import { Request, Response } from 'express';
import { userService, UserService } from '../services/user.service';
import { sendSuccess } from '../utils/response';
import { UnauthorizedError } from '../utils/errors';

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
    const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;

    const { users, pagination } = await this.service.searchUsers(q, page, limit);
    return sendSuccess(res, users, 200, pagination);
  };
}

export const userController = new UserController();
