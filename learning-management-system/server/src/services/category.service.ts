import { CategoryRepository } from '../repositories/category.repository';
import { CreateCategoryInput, UpdateCategoryInput } from '../validators/category.validator';
import { ConflictError, NotFoundError } from '../utils/appError';

export class CategoryService {
  private categoryRepository: CategoryRepository;

  constructor() {
    this.categoryRepository = new CategoryRepository();
  }

  private slugify(text: string): string {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  async getAllCategories() {
    return this.categoryRepository.findAll();
  }

  async getCategoryById(id: string) {
    const category = await this.categoryRepository.findById(id);
    if (!category) {
      throw new NotFoundError('Category not found', 'CATEGORY_NOT_FOUND');
    }
    return category;
  }

  async createCategory(input: CreateCategoryInput) {
    const existing = await this.categoryRepository.findByName(input.name);
    if (existing) {
      throw new ConflictError('Category name already exists', 'CATEGORY_ALREADY_EXISTS');
    }

    const slug = this.slugify(input.name);
    return this.categoryRepository.create({
      name: input.name,
      slug,
      description: input.description,
    });
  }

  async updateCategory(id: string, input: UpdateCategoryInput) {
    await this.getCategoryById(id);

    let slug: string | undefined;
    if (input.name) {
      const existing = await this.categoryRepository.findByName(input.name);
      if (existing && existing.id !== id) {
        throw new ConflictError('Category name already exists', 'CATEGORY_ALREADY_EXISTS');
      }
      slug = this.slugify(input.name);
    }

    return this.categoryRepository.update(id, {
      ...input,
      ...(slug ? { slug } : {}),
    });
  }

  async deleteCategory(id: string) {
    await this.getCategoryById(id);

    // The schema cascades a category delete into its courses, so this used to
    // answer a database error or wipe them silently. Refuse instead.
    const courseCount = await this.categoryRepository.countCourses(id);
    if (courseCount > 0) {
      throw new ConflictError(
        `This category still has ${courseCount} course(s). Move or delete them first.`
      );
    }

    return this.categoryRepository.delete(id);
  }
}
