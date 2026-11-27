import { Router } from "express";
import { categoryController } from "../controllers/category.controller";
import { requireAuth, requireRole } from "../middleware/auth";
import { UserRole } from "../types";

const router = Router();

// Publicly viewable categories
router.get("/", categoryController.getCategories);
router.get("/:id", categoryController.getCategoryById);

// Admin-only category management
router.post("/", requireAuth, requireRole(UserRole.ADMIN), categoryController.createCategory);
router.put("/:id", requireAuth, requireRole(UserRole.ADMIN), categoryController.updateCategory);
router.delete("/:id", requireAuth, requireRole(UserRole.ADMIN), categoryController.deleteCategory);

export default router;
