import { Router } from "express";
import * as applicationController from "../controllers/application.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import {
  createApplicationSchema,
  updateApplicationSchema,
  changeStatusSchema,
} from "../validators/application.validator";

const router = Router();

router.use(authenticate);

router.post("/", validate(createApplicationSchema), applicationController.create);
router.get("/", applicationController.list);
router.get("/:id", applicationController.getOne);
router.put("/:id", validate(updateApplicationSchema), applicationController.update);
router.patch("/:id/status", validate(changeStatusSchema), applicationController.changeStatus);
router.delete("/:id", applicationController.remove);

export default router;
