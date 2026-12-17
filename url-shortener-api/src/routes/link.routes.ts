import { Router } from 'express';
import { linkController } from '../controllers/link.controller';

/** API routes, mounted under /api. */
export const linkApiRouter = Router();
linkApiRouter.post('/links', linkController.create);
linkApiRouter.get('/links', linkController.list);
linkApiRouter.get('/links/:code', linkController.getOne);

/** The short link itself, mounted at the root so /<code> is as short as possible. */
export const redirectRouter = Router();
redirectRouter.get('/:code', linkController.redirect);
