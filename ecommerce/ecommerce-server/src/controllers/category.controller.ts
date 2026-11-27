import { Request, Response } from 'express';
import { CategoryService } from '../services/category.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getCategories = asyncHandler(async (req: Request, res: Response) => {
  const categories = await CategoryService.getAll();
  res.status(200).json({
    success: true,
    data: categories,
  });
});

export const getCategoryById = asyncHandler(async (req: Request, res: Response) => {
  const category = await CategoryService.getById(req.params.id);
  res.status(200).json({
    success: true,
    data: category,
  });
});

export const createCategory = asyncHandler(async (req: Request, res: Response) => {
  const category = await CategoryService.create(req.body);
  res.status(201).json({
    success: true,
    message: 'Category created successfully',
    data: category,
  });
});

export const updateCategory = asyncHandler(async (req: Request, res: Response) => {
  const category = await CategoryService.update(req.params.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Category updated successfully',
    data: category,
  });
});

export const deleteCategory = asyncHandler(async (req: Request, res: Response) => {
  await CategoryService.delete(req.params.id);
  res.status(200).json({
    success: true,
    message: 'Category deleted successfully',
  });
});
