import { Router } from 'express';
import healthRoutes from './health.routes';
import authRoutes from './auth.routes';
import coursesRoutes from './courses.routes';
import assignmentsRoutes from './assignments.routes';
import examsRoutes from './exams.routes';
import scheduleRoutes from './schedule.routes';
import notesRoutes from './notes.routes';
import notificationsRoutes from './notifications.routes';
import profileRoutes from './profile.routes';
import aiRoutes from './ai.routes';

const apiRouter = Router();

apiRouter.use('/health', healthRoutes);
apiRouter.use('/auth', authRoutes);
apiRouter.use('/courses', coursesRoutes);
apiRouter.use('/assignments', assignmentsRoutes);
apiRouter.use('/exams', examsRoutes);
apiRouter.use('/schedule', scheduleRoutes);
apiRouter.use('/notes', notesRoutes);
apiRouter.use('/notifications', notificationsRoutes);
apiRouter.use('/profile', profileRoutes);
apiRouter.use('/ai', aiRoutes);

export default apiRouter;
