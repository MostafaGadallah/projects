import { categoryRepository } from "../repositories/category.repository";
import { AuthenticatedUser, UserRole } from "../types";
import { CreateCategoryInput, UpdateCategoryInput } from "../validators/category.validator";
import { ConflictError, ForbiddenError, NotFoundError } from "../utils/errors";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export class CategoryService {
  public async getCategories(activeOnly = false) {
    return categoryRepository.findAll(activeOnly);
  }

  public async getCategoryById(id: string) {
    const category = await categoryRepository.findById(id);
    if (!category) {
      throw new NotFoundError("Category not found");
    }
    return category;
  }

  public async createCategory(user: AuthenticatedUser, input: CreateCategoryInput) {
    if (user.role !== UserRole.ADMIN) {
      throw new ForbiddenError("Only administrators can create support categories");
    }

    const slug = input.slug ? slugify(input.slug) : slugify(input.name);
    const existing = await categoryRepository.findBySlug(slug);
    if (existing) {
      throw new ConflictError("A category with this name or slug already exists");
    }

    return categoryRepository.create({
      name: input.name,
      slug,
      description: input.description,
      active: input.active ?? true,
    });
  }

  public async updateCategory(user: AuthenticatedUser, id: string, input: UpdateCategoryInput) {
    if (user.role !== UserRole.ADMIN) {
      throw new ForbiddenError("Only administrators can update support categories");
    }

    const category = await categoryRepository.findById(id);
    if (!category) {
      throw new NotFoundError("Category not found");
    }

    const updateData: any = {};
    if (input.name) updateData.name = input.name;
    if (input.description !== undefined) updateData.description = input.description;
    if (input.active !== undefined) updateData.active = input.active;

    if (input.slug || input.name) {
      const newSlug = input.slug ? slugify(input.slug) : slugify(input.name || category.name);
      if (newSlug !== category.slug) {
        const existing = await categoryRepository.findBySlug(newSlug);
        if (existing) throw new ConflictError("A category with this slug already exists");
        updateData.slug = newSlug;
      }
    }

    return categoryRepository.update(id, updateData);
  }

  public async deleteCategory(user: AuthenticatedUser, id: string) {
    if (user.role !== UserRole.ADMIN) {
      throw new ForbiddenError("Only administrators can delete support categories");
    }

    const category = await categoryRepository.findById(id);
    if (!category) {
      throw new NotFoundError("Category not found");
    }

    return categoryRepository.delete(id);
  }
}

export const categoryService = new CategoryService();
