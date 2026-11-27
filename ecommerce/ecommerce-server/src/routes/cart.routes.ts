import { Router } from 'express';
import {
  getCart,
  addCartItem,
  updateCartItem,
  removeCartItem,
  clearCart,
} from '../controllers/cart.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { addCartItemSchema, updateCartItemSchema } from '../validators/cart.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', getCart);
router.post('/items', validate(addCartItemSchema), addCartItem);
router.patch('/items/:id', validate(updateCartItemSchema), updateCartItem);
router.delete('/items/:id', removeCartItem);
router.delete('/', clearCart);

export default router;
