import { UserRepository } from '../repositories/user.repository';
import { ProjectRepository } from '../repositories/project.repository';
import { LogRepository } from '../repositories/log.repository';

export class AdminService {
  private userRepository: UserRepository;
  private projectRepository: ProjectRepository;
  private logRepository: LogRepository;

  constructor() {
    this.userRepository = new UserRepository();
    this.projectRepository = new ProjectRepository();
    this.logRepository = new LogRepository();
  }

  async getAllUsers(page: number = 1, limit: number = 50) {
    const skip = (page - 1) * limit;
    const { total, users } = await this.userRepository.findAll(skip, limit);
    return {
      users,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async updateUserStatus(userId: string, status: 'ACTIVE' | 'SUSPENDED') {
    return this.userRepository.updateStatus(userId, status);
  }

  async getAllProjects(page: number = 1, limit: number = 50) {
    const skip = (page - 1) * limit;
    const { total, projects } = await this.projectRepository.findAll(skip, limit);
    return {
      projects,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getGlobalAnalytics() {
    return this.logRepository.getAdminAnalytics();
  }

  async getRecentRequests(page: number = 1, limit: number = 50, projectId?: string, status?: number) {
    const skip = (page - 1) * limit;
    const { total, logs } = await this.logRepository.findRecentLogs({ skip, take: limit, projectId, status });
    return {
      requests: logs,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
