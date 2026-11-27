import { Response, NextFunction } from "express";
import { RequestWithUser } from "../types";
import { knowledgeService } from "../services/knowledge.service";
import { createKnowledgeArticleSchema, updateKnowledgeArticleSchema } from "../validators/knowledge.validator";

function getParam(param: string | string[] | undefined): string {
  if (Array.isArray(param)) return param[0] || "";
  return param || "";
}

export class KnowledgeController {
  public getPublicArticles = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
      const search = req.query.search as string;
      const categoryId = req.query.categoryId as string;
      const tag = req.query.tag as string;

      const result = await knowledgeService.getPublicArticles({
        page,
        limit,
        search,
        categoryId,
        tag,
      });

      res.status(200).json({
        success: true,
        data: result.data,
        meta: result.meta,
      });
    } catch (error) {
      next(error);
    }
  };

  public getArticleBySlug = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const slug = getParam(req.params.slug);
      const article = await knowledgeService.getArticleBySlug(slug, req.user);
      res.status(200).json({
        success: true,
        data: article,
      });
    } catch (error) {
      next(error);
    }
  };

  public getAdminArticles = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
      const search = req.query.search as string;
      const categoryId = req.query.categoryId as string;
      const status = req.query.status as any;
      const tag = req.query.tag as string;

      const result = await knowledgeService.getAdminArticles(req.user!, {
        page,
        limit,
        search,
        categoryId,
        status,
        tag,
      });

      res.status(200).json({
        success: true,
        data: result.data,
        meta: result.meta,
      });
    } catch (error) {
      next(error);
    }
  };

  public createArticle = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const input = createKnowledgeArticleSchema.parse(req.body);
      const article = await knowledgeService.createArticle(req.user!, input);
      res.status(201).json({
        success: true,
        message: "Article created successfully",
        data: article,
      });
    } catch (error) {
      next(error);
    }
  };

  public updateArticle = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const id = getParam(req.params.id);
      const input = updateKnowledgeArticleSchema.parse(req.body);
      const updated = await knowledgeService.updateArticle(req.user!, id, input);
      res.status(200).json({
        success: true,
        message: "Article updated successfully",
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  };

  public publishArticle = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const id = getParam(req.params.id);
      const updated = await knowledgeService.publishArticle(req.user!, id);
      res.status(200).json({
        success: true,
        message: "Article published successfully",
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  };

  public archiveArticle = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const id = getParam(req.params.id);
      const updated = await knowledgeService.archiveArticle(req.user!, id);
      res.status(200).json({
        success: true,
        message: "Article archived",
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  };

  public deleteArticle = async (req: RequestWithUser, res: Response, next: NextFunction) => {
    try {
      const id = getParam(req.params.id);
      await knowledgeService.deleteArticle(req.user!, id);
      res.status(200).json({
        success: true,
        message: "Article deleted successfully",
      });
    } catch (error) {
      next(error);
    }
  };
}

export const knowledgeController = new KnowledgeController();
