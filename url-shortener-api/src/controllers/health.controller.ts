import { Request, Response, NextFunction } from 'express';
import { healthService } from '../services/health.service';
import { ApiResponse } from '../types/api.types';

export class HealthController {
  public getHealth = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const healthData = await healthService.getHealthStatus();
      const response: ApiResponse = {
        success: true,
        data: healthData,
      };
      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };
}

export const healthController = new HealthController();
