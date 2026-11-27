import { Router } from "express";
import { adminController } from "../controllers/admin.controller";
import { requireAuth, requireRole } from "../middleware/auth";
import { UserRole } from "../types";

const router = Router();

router.use(requireAuth);

// Admin-only user management
router.get("/users", requireRole(UserRole.ADMIN), adminController.getUsers);
router.get("/users/:id", requireRole(UserRole.ADMIN), adminController.getUserById);
router.patch("/users/:id/status", requireRole(UserRole.ADMIN), adminController.updateUserStatus);
router.patch("/users/:id/role", requireRole(UserRole.ADMIN), adminController.updateUserRole);

// AI Usage & Telemetry analytics
router.get("/ai/usage", requireRole(UserRole.ADMIN), adminController.getAIUsage);

// System Support Analytics (Agents & Admins)
router.get("/analytics", requireRole(UserRole.AGENT, UserRole.ADMIN), adminController.getAnalytics);

export default router;
