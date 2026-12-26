import { Router } from "express";
import * as interviewController from "../controllers/interview.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { validate, validateQuery } from "../middlewares/validate.middleware";
import { createInterviewSchema, updateInterviewSchema } from "../validators/workflow.validator";
import { interviewListQuerySchema } from "../validators/query.validator";

const router = Router();

router.use(authenticate);

router.post("/", validate(createInterviewSchema), interviewController.create);
router.get("/", validateQuery(interviewListQuerySchema), interviewController.list);
router.get("/:id", interviewController.getOne);
router.put("/:id", validate(updateInterviewSchema), interviewController.update);
router.delete("/:id", interviewController.remove);

export default router;
