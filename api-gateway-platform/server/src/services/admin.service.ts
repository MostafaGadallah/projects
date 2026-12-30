import { prisma } from '../db/prisma';
import { UserRepository } from '../repositories/user.repository';
import { ConflictError, NotFoundError } from '../utils/errors';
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
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundError(`No user with id '${userId}'`);
    }

    // Suspending the last admin locks the admin portal for good: a suspended
    // account cannot log in, and nobody left can lift the suspension.
    if (status === 'SUSPENDED' && user.role === 'ADMIN' && user.status !== 'SUSPENDED') {
      const otherActiveAdmins = await prisma.user.count({
        where: { role: 'ADMIN', status: 'ACTIVE', id: { not: user.id } },
      });
      if (otherActiveAdmins === 0) {
        throw new ConflictError(
          'This is the only active admin account; make another account an admin first',
          'LAST_ADMIN'
        );
      }
    }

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
