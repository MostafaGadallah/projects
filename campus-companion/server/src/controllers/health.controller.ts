import { Request, Response } from 'express';
import { config } from '../config/env';

export function getHealthStatus(_req: Request, res: Response): void {
  res.status(200).json({
    success: true,
    message: 'Campus Companion API is running',
    environment: config.nodeEnv,
    timestamp: new Date().toISOString(),
  });
}
