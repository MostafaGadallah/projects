import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware';

import authRoutes from './routes/auth.routes';
import categoryRoutes from './routes/category.routes';
import courseRoutes from './routes/course.routes';
import { courseLessonRouter, lessonRouter } from './routes/lesson.routes';
import { courseEnrollmentRouter, enrollmentRouter } from './routes/enrollment.routes';
import { lessonProgressRouter, courseProgressRouter } from './routes/progress.routes';
import { courseAssignmentRouter, assignmentRouter, submissionRouter } from './routes/assignment.routes';
import { courseQuizRouter, quizRouter } from './routes/quiz.routes';
import adminRoutes from './routes/admin.routes';

const app: Express = express();

// Security and Logging Middleware
app.use(helmet());
// The client runs on its own port (3111 under `npm run dev:all`); CORS_ORIGIN
// in .env overrides it, and 127.0.0.1 is the same client.
app.use(
  cors({
    origin: [env.CORS_ORIGIN, env.CORS_ORIGIN.replace('//localhost', '//127.0.0.1')],
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Health Check Endpoint
app.get('/api/health', (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'LMS Backend API is up and running',
    timestamp: new Date().toISOString(),
    environment: env.NODE_ENV,
  });
});

// Primary API Routes
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/courses', courseRoutes);

// Course Nested Sub-Resources
app.use('/api/courses/:courseId/lessons', courseLessonRouter);
app.use('/api/courses/:courseId/enroll', courseEnrollmentRouter);
app.use('/api/courses/:courseId/progress', courseProgressRouter);
app.use('/api/courses/:courseId/assignments', courseAssignmentRouter);
app.use('/api/courses/:courseId/quizzes', courseQuizRouter);

// Direct Resource Routes
app.use('/api/lessons', lessonRouter);
app.use('/api/enrollments', enrollmentRouter);
app.use('/api/lessons/:lessonId/progress', lessonProgressRouter);
app.use('/api/assignments', assignmentRouter);
app.use('/api/submissions', submissionRouter);
app.use('/api/quizzes', quizRouter);
app.use('/api/admin', adminRoutes);

// Not Found and Error Handling Middlewares
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
