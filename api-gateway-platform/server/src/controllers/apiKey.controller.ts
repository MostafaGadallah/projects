import { Response, NextFunction } from 'express';
import { ApiKeyService } from '../services/apiKey.service';
import { sendSuccess } from '../utils/response';
import { AuthenticatedRequest } from '../types';

const apiKeyService = new ApiKeyService();

export class ApiKeyController {
  async createApiKey(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const isAdmin = req.user!.role === 'ADMIN';
      const result = await apiKeyService.createApiKey(
        req.params.projectId,
        req.user!.userId,
        req.body,
        isAdmin
      );
      sendSuccess(res, result, 201);
    } catch (error) {
      next(error);
    }
  }

  async getProjectApiKeys(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const isAdmin = req.user!.role === 'ADMIN';
      const keys = await apiKeyService.getProjectApiKeys(
        req.params.projectId,
        req.user!.userId,
        isAdmin
      );
      sendSuccess(res, { keys }, 200);
    } catch (error) {
      next(error);
    }
  }

  async revokeApiKey(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const isAdmin = req.user!.role === 'ADMIN';
      const key = await apiKeyService.revokeApiKey(req.params.id, req.user!.userId, isAdmin);
      sendSuccess(res, { key, message: 'API Key revoked successfully' }, 200);
    } catch (error) {
      next(error);
    }
  }

  async deleteApiKey(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const isAdmin = req.user!.role === 'ADMIN';
      await apiKeyService.deleteApiKey(req.params.id, req.user!.userId, isAdmin);
      sendSuccess(res, { message: 'API Key deleted successfully' }, 200);
    } catch (error) {
      next(error);
    }
  }
}
