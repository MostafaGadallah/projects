import { Request, Response } from 'express';
import { ApiKeyService } from './apiKey.service';
import { RateLimiterService } from './rateLimiter.service';
import { DemoService } from './demo.service';
import { LogRepository } from '../repositories/log.repository';
import { ProjectRepository } from '../repositories/project.repository';
import { generateRequestId } from '../utils/crypto';
import { env } from '../config/env';

export class GatewayService {
  private apiKeyService: ApiKeyService;
  private rateLimiterService: RateLimiterService;
  private demoService: DemoService;
  private logRepository: LogRepository;
  private projectRepository: ProjectRepository;

  constructor() {
    this.apiKeyService = new ApiKeyService();
    this.rateLimiterService = new RateLimiterService();
    this.demoService = new DemoService();
    this.logRepository = new LogRepository();
    this.projectRepository = new ProjectRepository();
  }

  /**
   * Logging is best effort. A log row that cannot be written must never turn a
   * client error into a 500 for the caller.
   */
  private async recordLog(data: Parameters<LogRepository['createLog']>[0]): Promise<void> {
    try {
      await this.logRepository.createLog(data);
    } catch (error) {
      if (env.NODE_ENV !== 'test') {
        console.error('[GatewayService] could not record the request log', error);
      }
    }
  }

  async processGatewayRequest(req: Request, res: Response): Promise<void> {
    const startTime = Date.now();
    const requestId = generateRequestId();

    // Extract parameters
    const projectId = req.params.projectId;
    const subPath = (req.params as any)[0] || '';
    const rawApiKey = req.header('X-API-Key') || req.header('x-api-key');

    // Attach X-Request-ID to response headers
    res.setHeader('X-Request-ID', requestId);

    // 0. The project has to exist before anything else: a mistyped id used to
    // reach the log writer and come back as a 500 with the ORM message in it.
    const targetProject = await this.projectRepository.findById(projectId);
    if (!targetProject) {
      res.status(404).json({
        success: false,
        error: {
          code: 'PROJECT_NOT_FOUND',
          message: 'No project exists for this gateway URL',
        },
      });
      return;
    }

    // 1. Validate API Key header presence
    if (!rawApiKey) {
      const responseTimeMs = Date.now() - startTime;
      await this.recordLog({
        requestId,
        projectId,
        method: req.method,
        path: `/gateway/${projectId}/${subPath}`,
        statusCode: 401,
        responseTimeMs,
        userAgent: req.header('user-agent'),
        ipAddress: req.ip,
        errorCode: 'MISSING_API_KEY',
      });

      res.status(401).json({
        success: false,
        error: {
          code: 'MISSING_API_KEY',
          message: 'API Key is required. Provide it via X-API-Key header.',
        },
      });
      return;
    }

    // 2. Validate API Key & Project status
    const authResult = await this.apiKeyService.validateKeyForGateway(rawApiKey, projectId);

    if (!authResult.valid) {
      const statusCode = authResult.statusCode || 401;
      const responseTimeMs = Date.now() - startTime;

      await this.recordLog({
        requestId,
        projectId,
        method: req.method,
        path: `/gateway/${projectId}/${subPath}`,
        statusCode,
        responseTimeMs,
        userAgent: req.header('user-agent'),
        ipAddress: req.ip,
        errorCode: authResult.errorCode,
      });

      res.status(statusCode).json({
        success: false,
        error: {
          code: authResult.errorCode,
          message: authResult.errorMessage,
        },
      });
      return;
    }

    const keyRecord = authResult.keyRecord!;
    const project = authResult.project!;

    // 3. Enforce Rate Limiting
    const policy = project.rateLimitPolicy || {
      requestsPerWindow: env.DEFAULT_RATE_LIMIT_REQUESTS,
      windowSeconds: env.DEFAULT_RATE_LIMIT_WINDOW_SECONDS,
      enabled: true,
    };

    let rateLimitResult = {
      allowed: true,
      limit: policy.requestsPerWindow,
      remaining: policy.requestsPerWindow,
      resetTimeMs: Date.now() + policy.windowSeconds * 1000,
    };

    if (policy.enabled) {
      rateLimitResult = await this.rateLimiterService.checkRateLimit(
        keyRecord.id,
        policy.requestsPerWindow,
        policy.windowSeconds
      );
    }

    // Set standard Rate-Limit Headers
    res.setHeader('X-RateLimit-Limit', rateLimitResult.limit.toString());
    res.setHeader('X-RateLimit-Remaining', rateLimitResult.remaining.toString());
    res.setHeader(
      'X-RateLimit-Reset',
      Math.ceil(rateLimitResult.resetTimeMs / 1000).toString()
    );

    if (!rateLimitResult.allowed) {
      const responseTimeMs = Date.now() - startTime;

      await this.recordLog({
        requestId,
        projectId,
        apiKeyId: keyRecord.id,
        method: req.method,
        path: `/gateway/${projectId}/${subPath}`,
        statusCode: 429,
        responseTimeMs,
        userAgent: req.header('user-agent'),
        ipAddress: req.ip,
        errorCode: 'RATE_LIMIT_EXCEEDED',
      });

      res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Rate limit exceeded. Too many requests.',
        },
      });
      return;
    }

    // 4. Proxy to Upstream Demo Service
    try {
      const demoResult = await this.demoService.handleDemoRequest(subPath, req.method, req.body);
      const responseTimeMs = Date.now() - startTime;

      await this.recordLog({
        requestId,
        projectId,
        apiKeyId: keyRecord.id,
        method: req.method,
        path: `/gateway/${projectId}/${subPath}`,
        statusCode: demoResult.statusCode,
        responseTimeMs,
        userAgent: req.header('user-agent'),
        ipAddress: req.ip,
      });

      // The upstream's own 404 is not a success: a gateway that answered
      // `success: true` with a 404 taught every client to trust a miss.
      if (demoResult.statusCode >= 200 && demoResult.statusCode < 300) {
        res.status(demoResult.statusCode).json({
          success: true,
          data: demoResult.data,
        });
      } else {
        const upstreamMessage =
          (demoResult.data as { message?: string } | undefined)?.message ??
          'The upstream service answered with an error';
        res.status(demoResult.statusCode).json({
          success: false,
          error: {
            code: 'UPSTREAM_ERROR_RESPONSE',
            message: upstreamMessage,
          },
        });
      }
    } catch (err: any) {
      const responseTimeMs = Date.now() - startTime;

      await this.recordLog({
        requestId,
        projectId,
        apiKeyId: keyRecord.id,
        method: req.method,
        path: `/gateway/${projectId}/${subPath}`,
        statusCode: 500,
        responseTimeMs,
        userAgent: req.header('user-agent'),
        ipAddress: req.ip,
        errorCode: 'UPSTREAM_ERROR',
      });

      // The caller gets a stable answer; the cause goes to the log, not to the
      // response, the same way an ORM message used to leak here.
      res.status(500).json({
        success: false,
        error: {
          code: 'UPSTREAM_ERROR',
          message: 'Error executing upstream API request',
        },
      });
    }
  }
}
