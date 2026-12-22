import { Router } from 'express';
import { linkController } from '../controllers/link.controller';
import { optionalAuth, requireAuth } from '../middleware/auth.middleware';
import { linkCreationRateLimiter } from '../middleware/rateLimit.middleware';

/** API routes, mounted under /api. */
export const linkApiRouter = Router();
linkApiRouter.post('/links', optionalAuth, linkCreationRateLimiter, linkController.create);
linkApiRouter.get('/links', linkController.list);
// Before /links/:code, or "mine" would be read as a code.
linkApiRouter.get('/links/mine', requireAuth, linkController.listMine);
linkApiRouter.get('/links/:code', linkController.getOne);
linkApiRouter.delete('/links/:code', requireAuth, linkController.remove);

/** The short link itself, mounted at the root so /<code> is as short as possible. */
export const redirectRouter = Router();
redirectRouter.get('/:code', linkController.redirect);
