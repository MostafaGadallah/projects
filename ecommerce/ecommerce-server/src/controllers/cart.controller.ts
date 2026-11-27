import { Response } from 'express';
import { CartService } from '../services/cart.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AuthenticatedRequest } from '../types/index.js';

export const getCart = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const cart = await CartService.getCart(req.user!.id);
  res.status(200).json({
    success: true,
    data: cart,
  });
});

export const addCartItem = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { productId, quantity } = req.body;
  const cart = await CartService.addItem(req.user!.id, productId, quantity);
  res.status(200).json({
    success: true,
    message: 'Item added to cart',
    data: cart,
  });
});

export const updateCartItem = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { quantity } = req.body;
  const cart = await CartService.updateItemQuantity(req.user!.id, req.params.id, quantity);
  res.status(200).json({
    success: true,
    message: 'Cart item updated',
    data: cart,
  });
});

export const removeCartItem = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const cart = await CartService.removeItem(req.user!.id, req.params.id);
  res.status(200).json({
    success: true,
    message: 'Item removed from cart',
    data: cart,
  });
});

export const clearCart = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const cart = await CartService.clearCart(req.user!.id);
  res.status(200).json({
    success: true,
    message: 'Cart cleared successfully',
    data: cart,
  });
});
