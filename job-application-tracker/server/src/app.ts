import express, { Express, Request, Response, NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import dotenv from "dotenv";
import apiRoutes from "./routes";
import { errorHandler } from "./middlewares/error.middleware";
import { AppError } from "./utils/appError";

dotenv.config();

export const app: Express = express();

// Security and utility middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}

// Health endpoint
app.get("/api/health", (req: Request, res: Response) => {
  res.status(200).json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    service: "Job Application Tracker API",
    version: "1.0.0",
  });
});

// Primary API routes
app.use("/api", apiRoutes);

// 404 Handler
app.use((req: Request, res: Response, next: NextFunction) => {
  next(AppError.notFound(`Cannot find ${req.method} ${req.originalUrl}`));
});

// Centralized error handler
app.use(errorHandler);
