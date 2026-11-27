import { Router } from 'express';
import { CategoriesController } from './categories.controller';
import { authenticate, requireRole } from '../../middlewares/auth.middleware';

const router = Router();

router.get('/', CategoriesController.listAll);
router.get('/:id', CategoriesController.getById);

router.post('/', authenticate, requireRole('ORGANIZER', 'ADMIN'), CategoriesController.create);
router.put('/:id', authenticate, requireRole('ORGANIZER', 'ADMIN'), CategoriesController.update);
router.delete('/:id', authenticate, requireRole('ADMIN'), CategoriesController.delete);

export default router;
