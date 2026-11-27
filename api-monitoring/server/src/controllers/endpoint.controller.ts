import { Request, Response, NextFunction } from 'express';
import { endpointService, EndpointService } from '../services/endpoint.service';
import { createEndpointSchema, updateEndpointSchema } from '../validators/endpoint.validator';
import { sendSuccess } from '../utils/response';

export class EndpointController {
  constructor(private service: EndpointService = endpointService) {}

  createEndpoint = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const validatedData = createEndpointSchema.parse(req.body);
      const endpoint = await this.service.createEndpoint(validatedData);
      sendSuccess(res, endpoint, 'Monitored endpoint created successfully', 201);
    } catch (error) {
      next(error);
    }
  };

  getEndpoints = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const endpoints = await this.service.getAllEndpoints();
      sendSuccess(res, endpoints);
    } catch (error) {
      next(error);
    }
  };

  getEndpointById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = req.params.id as string;
      const endpoint = await this.service.getEndpointById(id);
      sendSuccess(res, endpoint);
    } catch (error) {
      next(error);
    }
  };

  updateEndpoint = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = req.params.id as string;
      const validatedData = updateEndpointSchema.parse(req.body);
      const updatedEndpoint = await this.service.updateEndpoint(id, validatedData);
      sendSuccess(res, updatedEndpoint, 'Monitored endpoint updated successfully');
    } catch (error) {
      next(error);
    }
  };

  deleteEndpoint = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = req.params.id as string;
      await this.service.deleteEndpoint(id);
      sendSuccess(res, undefined, 'Monitored endpoint deleted successfully');
    } catch (error) {
      next(error);
    }
  };

  getEndpointChecks = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = req.params.id as string;
      const { paginationQuerySchema } = await import('../validators/pagination.validator');
      const { page, limit } = paginationQuerySchema.parse(req.query);
      const result = await this.service.getEndpointChecks(id, page, limit);
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  };
}

export const endpointController = new EndpointController();
