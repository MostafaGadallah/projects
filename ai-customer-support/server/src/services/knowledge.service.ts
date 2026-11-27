import { knowledgeRepository, KnowledgeFilterOptions } from "../repositories/knowledge.repository";
import { categoryRepository } from "../repositories/category.repository";
import { ArticleStatus, AuthenticatedUser, UserRole } from "../types";
import { CreateKnowledgeArticleInput, UpdateKnowledgeArticleInput } from "../validators/knowledge.validator";
import { BadRequestError, ForbiddenError, NotFoundError, ConflictError } from "../utils/errors";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export class KnowledgeService {
  public async getPublicArticles(options: KnowledgeFilterOptions) {
    return knowledgeRepository.findAll({
      ...options,
      status: ArticleStatus.PUBLISHED,
    });
  }

  public async getArticleBySlug(slug: string, user?: AuthenticatedUser) {
    const article = await knowledgeRepository.findBySlug(slug);
    if (!article) {
      throw new NotFoundError("Knowledge base article not found");
    }

    // Public/Customer can only view PUBLISHED articles
    if (article.status !== ArticleStatus.PUBLISHED) {
      if (!user || (user.role !== UserRole.ADMIN && user.role !== UserRole.AGENT)) {
        throw new NotFoundError("Knowledge base article not found");
      }
    }

    return article;
  }

  public async getAdminArticles(user: AuthenticatedUser, options: KnowledgeFilterOptions) {
    if (user.role !== UserRole.ADMIN && user.role !== UserRole.AGENT) {
      throw new ForbiddenError("Only agents and admins can manage knowledge base articles");
    }
    return knowledgeRepository.findAll(options);
  }

  public async createArticle(user: AuthenticatedUser, input: CreateKnowledgeArticleInput) {
    if (user.role !== UserRole.ADMIN && user.role !== UserRole.AGENT) {
      throw new ForbiddenError("Only agents and admins can create knowledge base articles");
    }

    const category = await categoryRepository.findById(input.categoryId);
    if (!category) {
      throw new BadRequestError("Invalid category specified for article");
    }

    const slug = input.slug ? slugify(input.slug) : slugify(input.title);

    const existingSlug = await knowledgeRepository.findBySlug(slug);
    if (existingSlug) {
      throw new ConflictError("An article with this title or slug already exists");
    }

    return knowledgeRepository.create({
      title: input.title,
      slug,
      content: input.content,
      categoryId: input.categoryId,
      status: input.status || ArticleStatus.DRAFT,
      tags: input.tags ? input.tags.join(",") : "",
      createdById: user.id,
    });
  }

  public async updateArticle(user: AuthenticatedUser, id: string, input: UpdateKnowledgeArticleInput) {
    if (user.role !== UserRole.ADMIN && user.role !== UserRole.AGENT) {
      throw new ForbiddenError("Only agents and admins can update knowledge base articles");
    }

    const article = await knowledgeRepository.findById(id);
    if (!article) {
      throw new NotFoundError("Knowledge base article not found");
    }

    const updateData: any = {
      updatedById: user.id,
    };

    if (input.title) updateData.title = input.title;
    if (input.content) updateData.content = input.content;
    if (input.status) updateData.status = input.status;
    if (input.categoryId) {
      const category = await categoryRepository.findById(input.categoryId);
      if (!category) throw new BadRequestError("Invalid category specified");
      updateData.categoryId = input.categoryId;
    }
    if (input.tags) updateData.tags = input.tags.join(",");

    if (input.slug || input.title) {
      const newSlug = input.slug ? slugify(input.slug) : slugify(input.title || article.title);
      if (newSlug !== article.slug) {
        const existing = await knowledgeRepository.findBySlug(newSlug);
        if (existing) throw new ConflictError("An article with this slug already exists");
        updateData.slug = newSlug;
      }
    }

    return knowledgeRepository.update(id, updateData);
  }

  public async publishArticle(user: AuthenticatedUser, id: string) {
    return this.updateArticle(user, id, { status: ArticleStatus.PUBLISHED });
  }

  public async archiveArticle(user: AuthenticatedUser, id: string) {
    return this.updateArticle(user, id, { status: ArticleStatus.ARCHIVED });
  }

  public async deleteArticle(user: AuthenticatedUser, id: string) {
    if (user.role !== UserRole.ADMIN) {
      throw new ForbiddenError("Only admins can delete knowledge base articles");
    }

    const article = await knowledgeRepository.findById(id);
    if (!article) {
      throw new NotFoundError("Knowledge base article not found");
    }

    return knowledgeRepository.delete(id);
  }
}

export const knowledgeService = new KnowledgeService();
