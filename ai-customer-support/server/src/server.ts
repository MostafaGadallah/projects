import app from "./app";
import { env } from "./config/env";
import { logger } from "./utils/logger";
import { prisma } from "./config/prisma";
import { initRealtime } from "./realtime/support";
import { listenWithFallback } from './utils/listen';

const server = listenWithFallback(app, env.PORT, (port) => {
  logger.info(`Server running on http://localhost:${port} [${env.NODE_ENV}]`);
  logger.info(`Active AI Provider: ${env.AI_PROVIDER}`);
});

initRealtime(server);

const gracefulShutdown = async (signal: string) => {
  logger.info(`Received ${signal}. Shutting down server gracefully...`);
  server.close(async () => {
    logger.info("HTTP Server closed.");
    await prisma.$disconnect();
    logger.info("Database connection disconnected.");
    process.exit(0);
  });
};

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));
