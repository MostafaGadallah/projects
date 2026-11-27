import { Router } from "express";
import { aiController } from "../controllers/ai.controller";
import { requireAuth } from "../middleware/auth";

const router = Router();

router.use(requireAuth);
router.post("/chat", aiController.chat);

export default router;
