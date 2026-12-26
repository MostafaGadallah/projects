import { Router } from "express";
import * as taskController from "../controllers/task.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { validate, validateQuery } from "../middlewares/validate.middleware";
import { createTaskSchema, updateTaskSchema } from "../validators/workflow.validator";
import { taskListQuerySchema } from "../validators/query.validator";

const router = Router();

router.use(authenticate);

router.post("/", validate(createTaskSchema), taskController.create);
router.get("/", validateQuery(taskListQuerySchema), taskController.list);
router.get("/:id", taskController.getOne);
router.put("/:id", validate(updateTaskSchema), taskController.update);
router.patch("/:id/complete", taskController.complete);
router.delete("/:id", taskController.remove);

export default router;
