import { Request, Response, NextFunction } from 'express';
import { GatewayService } from '../services/gateway.service';

const gatewayService = new GatewayService();

export class GatewayController {
  async handleGatewayRequest(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await gatewayService.processGatewayRequest(req, res);
    } catch (error) {
      next(error);
    }
  }
}
