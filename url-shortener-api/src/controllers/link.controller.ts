import { NextFunction, Request, Response } from 'express';
import { linkService, LinkService } from '../services/link.service';
import { ApiResponse } from '../types/api.types';

export class LinkController {
  constructor(private service: LinkService = linkService) {}

  public create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { targetUrl, expiresAt } = req.body ?? {};
      if (typeof targetUrl !== 'string' || targetUrl.trim() === '') {
        res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'targetUrl is required' },
        });
        return;
      }

      let expiry: Date | null = null;
      if (expiresAt !== undefined && expiresAt !== null) {
        const parsed = new Date(String(expiresAt));
        if (Number.isNaN(parsed.getTime())) {
          res.status(400).json({
            success: false,
            error: { code: 'VALIDATION_ERROR', message: 'expiresAt must be an ISO date' },
          });
          return;
        }
        expiry = parsed;
      }

      const link = await this.service.createLink(targetUrl.trim(), expiry);
      const base = `${req.protocol}://${req.get('host')}`;
      const response: ApiResponse = {
        success: true,
        data: { ...link, shortUrl: `${base}/${link.code}` },
      };
      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  };

  public redirect = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const code = req.params.code as string;
      // Express answers a HEAD request with the GET handler, and a link preview,
      // an uptime check or a crawler sends HEAD all day. Counting those as
      // clicks inflated the number the owner sees.
      const link =
        req.method === 'HEAD' ? await this.service.getLink(code) : await this.service.resolve(code);
      res.redirect(302, link.targetUrl);
    } catch (error) {
      next(error);
    }
  };

  public getOne = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const link = await this.service.getLink(req.params.code as string);
      const response: ApiResponse = { success: true, data: link };
      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };

  public list = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.service.listLinks();
      const response: ApiResponse = { success: true, data: result };
      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };
}

export const linkController = new LinkController();
