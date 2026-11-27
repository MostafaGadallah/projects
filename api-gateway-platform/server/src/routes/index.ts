import { Router } from 'express';
import authRoutes from './auth.routes';
import projectRoutes from './project.routes';
import apiKeyRoutes from './apiKey.routes';
import gatewayRoutes from './gateway.routes';
import analyticsRoutes from './analytics.routes';
import adminRoutes from './admin.routes';
import demoRoutes from './demo.routes';

const router = Router();

// Mount auth
router.use('/api/auth', authRoutes);

// Mount projects
router.use('/api/projects', projectRoutes);

// Mount API keys
router.use('/api', apiKeyRoutes);

// Mount analytics & usage
router.use('/api', analyticsRoutes);

// Mount admin
router.use('/api/admin', adminRoutes);

// Mount demo API directly (for direct non-gateway testing)
router.use('/demo-api', demoRoutes);

// Mount gateway router
router.use('/gateway', gatewayRoutes);

export default router;
