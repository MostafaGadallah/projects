import { Router } from "express";
import * as noteController from "../controllers/note.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import { createNoteSchema, updateNoteSchema } from "../validators/workflow.validator";

const router = Router();

router.use(authenticate);

router.post("/", validate(createNoteSchema), noteController.create);
router.get("/", noteController.list);
router.get("/:id", noteController.getOne);
router.put("/:id", validate(updateNoteSchema), noteController.update);
router.delete("/:id", noteController.remove);

export default router;
