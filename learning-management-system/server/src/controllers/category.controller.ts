import { Request, Response } from 'express';
import { CategoryService } from '../services/category.service';
import { sendSuccess } from '../utils/response';
import { catchAsync } from '../utils/catchAsync';

const categoryService = new CategoryService();

export const getAllCategories = catchAsync(async (req: Request, res: Response) => {
  const categories = await categoryService.getAllCategories();
  return sendSuccess(res, categories, 'Categories retrieved successfully', 200);
});

export const getCategoryById = catchAsync(async (req: Request, res: Response) => {
  const category = await categoryService.getCategoryById(req.params.id as string);
  return sendSuccess(res, category, 'Category retrieved successfully', 200);
});

export const createCategory = catchAsync(async (req: Request, res: Response) => {
  const category = await categoryService.createCategory(req.body);
  return sendSuccess(res, category, 'Category created successfully', 201);
});

export const updateCategory = catchAsync(async (req: Request, res: Response) => {
  const category = await categoryService.updateCategory(req.params.id as string, req.body);
  return sendSuccess(res, category, 'Category updated successfully', 200);
});

export const deleteCategory = catchAsync(async (req: Request, res: Response) => {
  await categoryService.deleteCategory(req.params.id as string);
  return sendSuccess(res, null, 'Category deleted successfully', 200);
});
