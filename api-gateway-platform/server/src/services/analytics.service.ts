import { LogRepository, LogFilterParams } from '../repositories/log.repository';
import { ProjectRepository } from '../repositories/project.repository';
import { NotFoundError, ForbiddenError } from '../utils/errors';

export class AnalyticsService {
  private logRepository: LogRepository;
  private projectRepository: ProjectRepository;

  constructor() {
    this.logRepository = new LogRepository();
    this.projectRepository = new ProjectRepository();
  }

  async getProjectLogs(params: LogFilterParams, userId: string, isAdmin: boolean = false) {
    const project = await this.projectRepository.findById(params.projectId);
    if (!project) {
      throw new NotFoundError('Project not found', 'PROJECT_NOT_FOUND');
    }

    if (!isAdmin && project.ownerId !== userId) {
      throw new ForbiddenError('You do not have permission to view logs for this project', 'ACCESS_DENIED');
    }

    return this.logRepository.findLogs(params);
  }

  async getProjectAnalyticsSummary(projectId: string, userId: string, from?: Date, to?: Date, isAdmin: boolean = false) {
    const project = await this.projectRepository.findById(projectId);
    if (!project) {
      throw new NotFoundError('Project not found', 'PROJECT_NOT_FOUND');
    }

    if (!isAdmin && project.ownerId !== userId) {
      throw new ForbiddenError('You do not have permission to view analytics for this project', 'ACCESS_DENIED');
    }

    return this.logRepository.getProjectAnalytics(projectId, from, to);
  }
}
