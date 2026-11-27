import { Request, Response } from 'express';
import { sendSuccess } from '../utils/response';

export const healthController = (_req: Request, res: Response): void => {
  sendSuccess(res, { status: 'ok', timestamp: new Date().toISOString() }, 'Server is healthy');
};
