import { Router } from "express";
import * as companyController from "../controllers/company.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import { createCompanySchema, updateCompanySchema } from "../validators/company.validator";

const router = Router();

router.use(authenticate);

router.post("/", validate(createCompanySchema), companyController.create);
router.get("/", companyController.list);
router.get("/:id", companyController.getOne);
router.put("/:id", validate(updateCompanySchema), companyController.update);
router.delete("/:id", companyController.remove);

export default router;
