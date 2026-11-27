import { Router } from "express";
import { knowledgeController } from "../controllers/knowledge.controller";
import { requireAuth, requireRole, optionalAuth } from "../middleware/auth";
import { UserRole } from "../types";

const router = Router();

// Public Knowledge Article Search & Viewing
router.get("/", optionalAuth, knowledgeController.getPublicArticles);
router.get("/:slug", optionalAuth, knowledgeController.getArticleBySlug);

// Admin / Agent Knowledge Article Management
router.get("/admin/all", requireAuth, requireRole(UserRole.AGENT, UserRole.ADMIN), knowledgeController.getAdminArticles);
router.post("/", requireAuth, requireRole(UserRole.AGENT, UserRole.ADMIN), knowledgeController.createArticle);
router.put("/:id", requireAuth, requireRole(UserRole.AGENT, UserRole.ADMIN), knowledgeController.updateArticle);
router.post("/:id/publish", requireAuth, requireRole(UserRole.AGENT, UserRole.ADMIN), knowledgeController.publishArticle);
router.post("/:id/archive", requireAuth, requireRole(UserRole.AGENT, UserRole.ADMIN), knowledgeController.archiveArticle);
router.delete("/:id", requireAuth, requireRole(UserRole.ADMIN), knowledgeController.deleteArticle);

export default router;
