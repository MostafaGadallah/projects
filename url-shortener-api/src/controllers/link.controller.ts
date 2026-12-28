import { NextFunction, Request, Response } from 'express';
import { ShortLink } from '@prisma/client';
import { linkService, LinkService } from '../services/link.service';
import { AuthedRequest } from '../middleware/auth.middleware';
import { ApiError } from '../utils/apiError';
import { ApiResponse } from '../types/api.types';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

/** page/limit from the query string, or a 400 that names the bad field. */
function readPagination(req: Request): { page: number; limit: number } {
  const rawPage = req.query.page;
  const rawLimit = req.query.limit;

  const page = rawPage === undefined ? 1 : Number(rawPage);
  const limit = rawLimit === undefined ? DEFAULT_LIMIT : Number(rawLimit);

  if (!Number.isInteger(page) || page < 1) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'page must be a whole number of at least 1');
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
    throw new ApiError(400, 'VALIDATION_ERROR', `limit must be a whole number between 1 and ${MAX_LIMIT}`);
  }

  return { page, limit };
}

function baseUrl(req: Request): string {
  return `${req.protocol}://${req.get('host')}`;
}

/**
 * The owner id stays out of the response: a public short link should not let
 * anyone see that two links belong to the same account.
 */
function toPublicLink(link: ShortLink, base: string) {
  const { userId: _userId, ...rest } = link;
  return { ...rest, shortUrl: `${base}/${link.code}` };
}

export class LinkController {
  constructor(private service: LinkService = linkService) {}

  public create = async (req: AuthedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { targetUrl, expiresAt, alias } = req.body ?? {};
      if (typeof targetUrl !== 'string' || targetUrl.trim() === '') {
        res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'targetUrl is required' },
        });
        return;
      }
      if (alias !== undefined && alias !== null && typeof alias !== 'string') {
        res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'alias must be a string' },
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

      const link = await this.service.createLink(targetUrl.trim(), expiry, {
        userId: req.user?.id ?? null,
        alias: typeof alias === 'string' ? alias : null,
      });

      const response: ApiResponse = { success: true, data: toPublicLink(link, baseUrl(req)) };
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
        req.method === 'HEAD'
          ? await this.service.resolveWithoutVisit(code)
          : await this.service.resolve(code);
      res.redirect(302, link.targetUrl);
    } catch (error) {
      next(error);
    }
  };

  public getOne = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const link = await this.service.getLink(req.params.code as string);
      const response: ApiResponse = { success: true, data: toPublicLink(link, baseUrl(req)) };
      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };

  public list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { page, limit } = readPagination(req);
      const result = await this.service.listLinks(page, limit);
      const base = baseUrl(req);
      const response: ApiResponse = {
        success: true,
        data: {
          ...result,
          items: result.items.map((link) => toPublicLink(link, base)),
        },
      };
      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };

  public listMine = async (req: AuthedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { page, limit } = readPagination(req);
      const result = await this.service.listUserLinks(req.user!.id, page, limit);
      const base = baseUrl(req);
      const response: ApiResponse = {
        success: true,
        data: {
          ...result,
          items: result.items.map((link) => toPublicLink(link, base)),
        },
      };
      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };

  public remove = async (req: AuthedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.service.deleteLink(req.params.code as string, req.user!.id);
      const response: ApiResponse = { success: true, data: { code: req.params.code, deleted: true } };
      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };
}

export const linkController = new LinkController();
