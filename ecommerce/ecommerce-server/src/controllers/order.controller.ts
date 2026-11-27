import { Response } from 'express';
import { OrderService } from '../services/order.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AuthenticatedRequest, OrderStatus } from '../types/index.js';

export const createOrder = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const order = await OrderService.checkout(req.user!.id, req.body);
  res.status(201).json({
    success: true,
    message: 'Order created successfully',
    data: order,
  });
});

export const getUserOrders = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const orders = await OrderService.getUserOrders(req.user!.id);
  res.status(200).json({
    success: true,
    data: orders,
  });
});

export const getOrderById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const order = await OrderService.getOrderById(
    req.params.id,
    req.user!.id,
    req.user!.role
  );
  res.status(200).json({
    success: true,
    data: order,
  });
});

export const getAllOrdersAdmin = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const orders = await OrderService.getAllOrdersAdmin();
  res.status(200).json({
    success: true,
    data: orders,
  });
});

export const updateOrderStatusAdmin = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { status } = req.body as { status: OrderStatus };
  const order = await OrderService.updateOrderStatusAdmin(req.params.id, status);
  res.status(200).json({
    success: true,
    message: `Order status updated to ${status}`,
    data: order,
  });
});
