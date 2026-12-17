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
// The web client runs on its own port (3110 under `npm run dev:all`);
// CLIENT_URL in .env overrides it, and 127.0.0.1 is the same client.
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3110";
app.use(
  cors({
    origin: [CLIENT_URL, CLIENT_URL.replace("//localhost", "//127.0.0.1")],
    credentials: true,
  })
);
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
