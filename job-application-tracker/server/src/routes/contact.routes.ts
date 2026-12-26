import { Router } from "express";
import * as contactController from "../controllers/contact.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { validate, validateQuery } from "../middlewares/validate.middleware";
import { createContactSchema, updateContactSchema } from "../validators/workflow.validator";
import { contactListQuerySchema } from "../validators/query.validator";

const router = Router();

router.use(authenticate);

router.post("/", validate(createContactSchema), contactController.create);
router.get("/", validateQuery(contactListQuerySchema), contactController.list);
router.get("/:id", contactController.getOne);
router.put("/:id", validate(updateContactSchema), contactController.update);
router.delete("/:id", contactController.remove);

export default router;
