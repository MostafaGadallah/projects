import { Request, Response, NextFunction } from 'express';
import { DemoService } from '../services/demo.service';
import { sendSuccess } from '../utils/response';

const demoService = new DemoService();

export class DemoController {
  async directDemoRequest(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const subPath = req.path;
      const result = await demoService.handleDemoRequest(subPath, req.method, req.body);
      res.status(result.statusCode).json({
        success: result.statusCode < 400,
        data: result.data,
      });
    } catch (error) {
      next(error);
    }
  }
}
