import { Response, NextFunction } from 'express';
import { ProjectService } from '../services/project.service';
import { sendSuccess } from '../utils/response';
import { AuthenticatedRequest } from '../types';

const projectService = new ProjectService();

export class ProjectController {
  async createProject(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const project = await projectService.createProject(req.user!.userId, req.body);
      sendSuccess(res, { project }, 201);
    } catch (error) {
      next(error);
    }
  }

  async getProjects(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const projects = await projectService.getUserProjects(req.user!.userId);
      sendSuccess(res, { projects }, 200);
    } catch (error) {
      next(error);
    }
  }

  async getProjectById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const isAdmin = req.user!.role === 'ADMIN';
      const project = await projectService.getProjectById(req.params.id, req.user!.userId, isAdmin);
      sendSuccess(res, { project }, 200);
    } catch (error) {
      next(error);
    }
  }

  async updateProject(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const isAdmin = req.user!.role === 'ADMIN';
      const project = await projectService.updateProject(req.params.id, req.user!.userId, req.body, isAdmin);
      sendSuccess(res, { project }, 200);
    } catch (error) {
      next(error);
    }
  }

  async deleteProject(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const isAdmin = req.user!.role === 'ADMIN';
      await projectService.deleteProject(req.params.id, req.user!.userId, isAdmin);
      sendSuccess(res, { message: 'Project deleted successfully' }, 200);
    } catch (error) {
      next(error);
    }
  }

  async getRateLimitPolicy(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const isAdmin = req.user!.role === 'ADMIN';
      const policy = await projectService.getRateLimitPolicy(req.params.id, req.user!.userId, isAdmin);
      sendSuccess(res, { policy }, 200);
    } catch (error) {
      next(error);
    }
  }

  async updateRateLimitPolicy(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const isAdmin = req.user!.role === 'ADMIN';
      const policy = await projectService.updateRateLimitPolicy(
        req.params.id,
        req.user!.userId,
        req.body,
        isAdmin
      );
      sendSuccess(res, { policy }, 200);
    } catch (error) {
      next(error);
    }
  }
}
