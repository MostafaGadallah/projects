import { Router } from "express";
import * as reminderController from "../controllers/reminder.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { validate, validateQuery } from "../middlewares/validate.middleware";
import { createReminderSchema, updateReminderSchema } from "../validators/workflow.validator";
import { reminderListQuerySchema } from "../validators/query.validator";

const router = Router();

router.use(authenticate);

router.post("/", validate(createReminderSchema), reminderController.create);
router.get("/", validateQuery(reminderListQuerySchema), reminderController.list);
router.put("/:id", validate(updateReminderSchema), reminderController.update);
router.patch("/:id/dismiss", reminderController.dismiss);
router.delete("/:id", reminderController.remove);

export default router;
