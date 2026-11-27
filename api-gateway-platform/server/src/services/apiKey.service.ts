import { ApiKeyRepository } from '../repositories/apiKey.repository';
import { ProjectRepository } from '../repositories/project.repository';
import { generateApiKey, hashApiKey } from '../utils/crypto';
import { NotFoundError, ForbiddenError, BadRequestError } from '../utils/errors';
import { CreateApiKeyInput } from '../validators/key.validator';

export class ApiKeyService {
  private apiKeyRepository: ApiKeyRepository;
  private projectRepository: ProjectRepository;

  constructor() {
    this.apiKeyRepository = new ApiKeyRepository();
    this.projectRepository = new ProjectRepository();
  }

  async createApiKey(projectId: string, userId: string, input: CreateApiKeyInput, isAdmin: boolean = false) {
    const project = await this.projectRepository.findById(projectId);
    if (!project) {
      throw new NotFoundError('Project not found', 'PROJECT_NOT_FOUND');
    }

    if (!isAdmin && project.ownerId !== userId) {
      throw new ForbiddenError('You do not have permission to manage keys for this project', 'ACCESS_DENIED');
    }

    const { rawKey, keyPrefix, keyHash } = generateApiKey();

    let expiresAt: Date | undefined;
    if (input.expiresInDays) {
      expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + input.expiresInDays);
    }

    const createdKey = await this.apiKeyRepository.create({
      projectId,
      name: input.name,
      keyPrefix,
      keyHash,
      expiresAt,
    });

    return {
      apiKey: createdKey,
      secretKey: rawKey, // High security requirement: rawKey returned ONLY upon creation!
    };
  }

  async getProjectApiKeys(projectId: string, userId: string, isAdmin: boolean = false) {
    const project = await this.projectRepository.findById(projectId);
    if (!project) {
      throw new NotFoundError('Project not found', 'PROJECT_NOT_FOUND');
    }

    if (!isAdmin && project.ownerId !== userId) {
      throw new ForbiddenError('You do not have permission to view keys for this project', 'ACCESS_DENIED');
    }

    return this.apiKeyRepository.findByProjectId(projectId);
  }

  async revokeApiKey(keyId: string, userId: string, isAdmin: boolean = false) {
    const key = await this.apiKeyRepository.findById(keyId);
    if (!key) {
      throw new NotFoundError('API Key not found', 'KEY_NOT_FOUND');
    }

    if (!isAdmin && key.project.ownerId !== userId) {
      throw new ForbiddenError('You do not have permission to revoke this API key', 'ACCESS_DENIED');
    }

    if (key.status === 'REVOKED') {
      throw new BadRequestError('API key is already revoked', 'KEY_ALREADY_REVOKED');
    }

    return this.apiKeyRepository.revoke(keyId);
  }

  async deleteApiKey(keyId: string, userId: string, isAdmin: boolean = false) {
    const key = await this.apiKeyRepository.findById(keyId);
    if (!key) {
      throw new NotFoundError('API Key not found', 'KEY_NOT_FOUND');
    }

    if (!isAdmin && key.project.ownerId !== userId) {
      throw new ForbiddenError('You do not have permission to delete this API key', 'ACCESS_DENIED');
    }

    return this.apiKeyRepository.delete(keyId);
  }

  async validateKeyForGateway(rawKey: string, targetProjectId: string) {
    const keyHash = hashApiKey(rawKey);
    const keyRecord = await this.apiKeyRepository.findByHash(keyHash);

    if (!keyRecord) {
      return { valid: false, errorCode: 'INVALID_API_KEY', errorMessage: 'Invalid API key', statusCode: 401 };
    }

    if (keyRecord.projectId !== targetProjectId) {
      return { valid: false, errorCode: 'PROJECT_MISMATCH', errorMessage: 'API key does not belong to this project', statusCode: 403 };
    }

    if (keyRecord.status === 'REVOKED') {
      return { valid: false, errorCode: 'KEY_REVOKED', errorMessage: 'API key has been revoked', statusCode: 401 };
    }

    if (keyRecord.expiresAt && new Date(keyRecord.expiresAt) < new Date()) {
      return { valid: false, errorCode: 'KEY_EXPIRED', errorMessage: 'API key has expired', statusCode: 401 };
    }

    if (keyRecord.project.status === 'DISABLED') {
      return { valid: false, errorCode: 'PROJECT_DISABLED', errorMessage: 'Target API project is disabled', statusCode: 403 };
    }

    if (keyRecord.project.owner.status === 'SUSPENDED') {
      return { valid: false, errorCode: 'OWNER_SUSPENDED', errorMessage: 'Project owner account is suspended', statusCode: 403 };
    }

    // Update last used timestamp asynchronously
    this.apiKeyRepository.updateLastUsed(keyRecord.id).catch(() => {});

    return {
      valid: true,
      keyRecord,
      project: keyRecord.project,
    };
  }
}
