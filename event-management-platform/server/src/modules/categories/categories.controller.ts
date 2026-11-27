import { Request, Response, NextFunction } from 'express';
import { CategoriesService } from './categories.service';
import { createCategorySchema, updateCategorySchema } from './categories.validator';
import { sendSuccess } from '../../utils/response';

export class CategoriesController {
  static async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = createCategorySchema.parse(req.body);
      const category = await CategoriesService.create(validated);
      sendSuccess(res, category, 'Category created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  static async listAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const categories = await CategoriesService.listAll();
      sendSuccess(res, categories, 'Categories fetched successfully');
    } catch (error) {
      next(error);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const category = await CategoriesService.getById(req.params.id as string);
      sendSuccess(res, category, 'Category retrieved');
    } catch (error) {
      next(error);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validated = updateCategorySchema.parse(req.body);
      const category = await CategoriesService.update(req.params.id as string, validated);
      sendSuccess(res, category, 'Category updated successfully');
    } catch (error) {
      next(error);
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await CategoriesService.delete(req.params.id as string);
      sendSuccess(res, null, 'Category deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}
