import { Router, Request, Response } from 'express';
import { sendSuccess } from '../utils/response';
import { env } from '../config/env';

const router = Router();

router.get('/', (_req: Request, res: Response) => {
  sendSuccess(
    res,
    {
      environment: env.NODE_ENV,
      timestamp: new Date().toISOString(),
    },
    'API is healthy'
  );
});

export default router;
