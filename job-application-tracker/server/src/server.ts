import { app } from "./app";
import { prisma } from "./config/prisma";
import { listenWithFallback } from './utils/listen';

const PORT = Number(process.env.PORT ?? 5110);

const server = listenWithFallback(app, PORT, (port) => {
  console.log(`🚀 Job Application Tracker API listening on port ${port} [${process.env.NODE_ENV || "development"}]`);
});

const gracefulShutdown = async (signal: string) => {
  console.log(`\nReceived ${signal}. Gracefully shutting down...`);
  server.close(async () => {
    console.log("HTTP server closed.");
    await prisma.$disconnect();
    console.log("Prisma client disconnected.");
    process.exit(0);
  });
};

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
