import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env";
import routes from "./routes";
import { errorHandler } from "./middleware/errorHandler";

const app = express();

// Security Middlewares
app.use(helmet());
// The web client runs on its own port (3101 under `npm run dev:all`); CLIENT_URL
// in .env overrides it, and 127.0.0.1 is the same client.
app.use(
  cors({
    origin: [env.CLIENT_URL, env.CLIENT_URL.replace("//localhost", "//127.0.0.1")],
    credentials: true,
  })
);

// Body Parsing & Logging
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));

if (env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}

// Health check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    service: "AI Customer Support Platform API",
    timestamp: new Date().toISOString(),
    env: env.NODE_ENV,
    aiProvider: env.AI_PROVIDER,
  });
});

// API Routes
app.use("/api", routes);

// 404 Route Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
    code: "NOT_FOUND",
  });
});

// Centralized Error Handler
app.use(errorHandler);

export default app;
