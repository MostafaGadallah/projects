import { ProjectRepository } from '../repositories/project.repository';
import { RateLimitPolicyRepository } from '../repositories/rateLimitPolicy.repository';
import { NotFoundError, ForbiddenError } from '../utils/errors';
import { CreateProjectInput, UpdateProjectInput } from '../validators/project.validator';
import { UpdateRateLimitPolicyInput } from '../validators/rateLimit.validator';

export class ProjectService {
  private projectRepository: ProjectRepository;
  private rateLimitPolicyRepository: RateLimitPolicyRepository;

  constructor() {
    this.projectRepository = new ProjectRepository();
    this.rateLimitPolicyRepository = new RateLimitPolicyRepository();
  }

  async createProject(userId: string, input: CreateProjectInput) {
    return this.projectRepository.create({
      name: input.name,
      description: input.description,
      ownerId: userId,
    });
  }

  async getUserProjects(userId: string) {
    return this.projectRepository.findByOwnerId(userId);
  }

  async getProjectById(projectId: string, userId: string, isAdmin: boolean = false) {
    const project = await this.projectRepository.findById(projectId);
    if (!project) {
      throw new NotFoundError('Project not found', 'PROJECT_NOT_FOUND');
    }

    if (!isAdmin && project.ownerId !== userId) {
      throw new ForbiddenError('You do not have permission to access this project', 'ACCESS_DENIED');
    }

    return project;
  }

  async updateProject(projectId: string, userId: string, input: UpdateProjectInput, isAdmin: boolean = false) {
    await this.getProjectById(projectId, userId, isAdmin);
    return this.projectRepository.update(projectId, input);
  }

  async deleteProject(projectId: string, userId: string, isAdmin: boolean = false) {
    await this.getProjectById(projectId, userId, isAdmin);
    return this.projectRepository.delete(projectId);
  }

  async getRateLimitPolicy(projectId: string, userId: string, isAdmin: boolean = false) {
    await this.getProjectById(projectId, userId, isAdmin);
    const policy = await this.rateLimitPolicyRepository.findByProjectId(projectId);
    if (!policy) {
      throw new NotFoundError('Rate limit policy not found', 'POLICY_NOT_FOUND');
    }
    return policy;
  }

  async updateRateLimitPolicy(
    projectId: string,
    userId: string,
    input: UpdateRateLimitPolicyInput,
    isAdmin: boolean = false
  ) {
    await this.getProjectById(projectId, userId, isAdmin);
    return this.rateLimitPolicyRepository.upsert(projectId, input);
  }
}
