import { Request, Response } from 'express';
import { ProductService } from '../services/product.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getProducts = asyncHandler(async (req: Request, res: Response) => {
  const page = req.query.page ? parseInt(req.query.page as string, 10) : undefined;
  const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : undefined;
  const search = req.query.search as string;
  const category = req.query.category as string;
  const minPrice = req.query.minPrice ? parseFloat(req.query.minPrice as string) : undefined;
  const maxPrice = req.query.maxPrice ? parseFloat(req.query.maxPrice as string) : undefined;
  const sortBy = req.query.sortBy as any;

  const result = await ProductService.getAll({
    page,
    limit,
    search,
    category,
    minPrice,
    maxPrice,
    sortBy,
  });

  res.status(200).json({
    success: true,
    data: result.products,
    meta: result.meta,
  });
});

export const getProductById = asyncHandler(async (req: Request, res: Response) => {
  const product = await ProductService.getById(req.params.id);
  res.status(200).json({
    success: true,
    data: product,
  });
});

export const createProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await ProductService.create(req.body);
  res.status(201).json({
    success: true,
    message: 'Product created successfully',
    data: product,
  });
});

export const updateProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await ProductService.update(req.params.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Product updated successfully',
    data: product,
  });
});

export const deleteProduct = asyncHandler(async (req: Request, res: Response) => {
  await ProductService.delete(req.params.id);
  res.status(200).json({
    success: true,
    message: 'Product deleted successfully',
  });
});
