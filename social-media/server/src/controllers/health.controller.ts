import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { sendSuccess } from '../utils/response';

export const getHealthStatus = async (_req: Request, res: Response) => {
  let dbStatus = 'disconnected';
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = 'connected';
  } catch (_err) {
    dbStatus = 'disconnected';
  }

  return sendSuccess(res, {
    status: 'ok',
    timestamp: new Date().toISOString(),
    database: dbStatus,
  });
};
