import { Router } from 'express';
import { DemoController } from '../controllers/demo.controller';

const router = Router();
const controller = new DemoController();

router.all('/*', (req, res, next) => controller.directDemoRequest(req, res, next));

export default router;
