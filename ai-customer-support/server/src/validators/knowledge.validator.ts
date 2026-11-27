import { z } from "zod";
import { ArticleStatus } from "../types";

export const createKnowledgeArticleSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").max(200),
  slug: z.string().min(3).regex(/^[a-z0-9-]+$/, "Slug must contain only lowercase letters, numbers, and hyphens").optional(),
  content: z.string().min(10, "Content must be at least 10 characters"),
  categoryId: z.string().uuid("Invalid category ID"),
  status: z.nativeEnum(ArticleStatus).optional().default(ArticleStatus.DRAFT),
  tags: z.array(z.string()).optional().default([]),
});

export const updateKnowledgeArticleSchema = z.object({
  title: z.string().min(3).max(200).optional(),
  slug: z.string().min(3).regex(/^[a-z0-9-]+$/).optional(),
  content: z.string().min(10).optional(),
  categoryId: z.string().uuid().optional(),
  status: z.nativeEnum(ArticleStatus).optional(),
  tags: z.array(z.string()).optional(),
});

export type CreateKnowledgeArticleInput = z.infer<typeof createKnowledgeArticleSchema>;
export type UpdateKnowledgeArticleInput = z.infer<typeof updateKnowledgeArticleSchema>;
