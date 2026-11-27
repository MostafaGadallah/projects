import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import routes from './routes';
import { errorHandler } from './middleware/error.middleware';
import { sendSuccess } from './utils/response';

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Healthcheck
app.get('/health', (_req, res) => {
  sendSuccess(res, { status: 'healthy', timestamp: new Date() }, 'Server is healthy');
});

// API routes
app.use('/api', routes);

// Centralized error handler
app.use(errorHandler);

export default app;
