import { Router } from "express";
import * as activityController from "../controllers/activity.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { validateQuery } from "../middlewares/validate.middleware";
import { activityListQuerySchema } from "../validators/query.validator";

const router = Router();

router.use(authenticate);
router.get("/", validateQuery(activityListQuerySchema), activityController.list);

export default router;
