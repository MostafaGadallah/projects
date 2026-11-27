import { Router } from "express";
import authRoutes from "./auth.routes";
import ticketRoutes from "./ticket.routes";
import knowledgeRoutes from "./knowledge.routes";
import categoryRoutes from "./category.routes";
import aiRoutes from "./ai.routes";
import adminRoutes from "./admin.routes";

const router = Router();

router.use("/auth", authRoutes);
router.use("/tickets", ticketRoutes);
router.use("/knowledge", knowledgeRoutes);
router.use("/categories", categoryRoutes);
router.use("/ai", aiRoutes);
router.use("/admin", adminRoutes);

export default router;
