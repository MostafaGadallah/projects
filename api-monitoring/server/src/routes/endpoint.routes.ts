import { Router } from 'express';
import { endpointController } from '../controllers/endpoint.controller';

import { analyticsController } from '../controllers/analytics.controller';
import { alertController } from '../controllers/alert.controller';

const router = Router();

router.post('/', endpointController.createEndpoint);
router.get('/', endpointController.getEndpoints);
router.get('/:id', endpointController.getEndpointById);
router.get('/:id/checks', endpointController.getEndpointChecks);
router.get('/:id/status', analyticsController.getEndpointStatus);
router.get('/:id/stats', analyticsController.getEndpointStats);
router.get('/:id/failures', analyticsController.getEndpointFailures);
router.get('/:id/alerts', alertController.getEndpointAlerts);
router.patch('/:id', endpointController.updateEndpoint);
router.delete('/:id', endpointController.deleteEndpoint);

export default router;
