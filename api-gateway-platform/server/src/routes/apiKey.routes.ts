import { Router } from 'express';
import { ApiKeyController } from '../controllers/apiKey.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { createApiKeySchema } from '../validators/key.validator';

const router = Router();
const controller = new ApiKeyController();

router.use(authenticate);

// Create API Key for a project
router.post('/projects/:projectId/keys', validate(createApiKeySchema), (req, res, next) =>
  controller.createApiKey(req, res, next)
);

// List API Keys for a project
router.get('/projects/:projectId/keys', (req, res, next) =>
  controller.getProjectApiKeys(req, res, next)
);

// Revoke API Key
router.post('/keys/:id/revoke', (req, res, next) => controller.revokeApiKey(req, res, next));

// Delete API Key
router.delete('/keys/:id', (req, res, next) => controller.deleteApiKey(req, res, next));

export default router;
