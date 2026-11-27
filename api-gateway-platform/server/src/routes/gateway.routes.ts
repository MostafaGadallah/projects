import { Router } from 'express';
import { GatewayController } from '../controllers/gateway.controller';

const router = Router();
const controller = new GatewayController();

// Target route: /gateway/:projectId/*
router.all('/:projectId/*', (req, res, next) => controller.handleGatewayRequest(req, res, next));
router.all('/:projectId', (req, res, next) => controller.handleGatewayRequest(req, res, next));

export default router;
