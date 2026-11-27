import { Response, NextFunction } from "express";
import { RequestWithUser } from "../types";
import { categoryService } from "../services/category.service";
import { createCategorySchema, updateCategorySchema } from "../validators/category.validator";

function getParam(param: string | string[] | undefined): string {
  if (Array.isArray(param)) return param[0] || "";
  return param || "";
}

export class CategoryController {
  public getCategories = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const activeOnly = req.query.active === "true";
      const categories = await categoryService.getCategories(activeOnly);
      res.status(200).json({
        success: true,
        data: categories,
      });
    } catch (error) {
      next(error);
    }
  };

  public getCategoryById = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const id = getParam(req.params.id);
      const category = await categoryService.getCategoryById(id);
      res.status(200).json({
        success: true,
        data: category,
      });
    } catch (error) {
      next(error);
    }
  };

  public createCategory = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const input = createCategorySchema.parse(req.body);
      const category = await categoryService.createCategory(req.user!, input);
      res.status(201).json({
        success: true,
        message: "Category created successfully",
        data: category,
      });
    } catch (error) {
      next(error);
    }
  };

  public updateCategory = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const id = getParam(req.params.id);
      const input = updateCategorySchema.parse(req.body);
      const updated = await categoryService.updateCategory(req.user!, id, input);
      res.status(200).json({
        success: true,
        message: "Category updated successfully",
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  };

  public deleteCategory = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const id = getParam(req.params.id);
      await categoryService.deleteCategory(req.user!, id);
      res.status(200).json({
        success: true,
        message: "Category deleted successfully",
      });
    } catch (error) {
      next(error);
    }
  };
}

export const categoryController = new CategoryController();
