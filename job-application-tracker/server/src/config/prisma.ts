import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";

// A missing .env must not stop `npm install && npm run dev`: development falls
// back to a local SQLite file, and production refuses to start without one.
dotenv.config();
if (!process.env.DATABASE_URL) {
  if (process.env.NODE_ENV === "production") {
    throw new Error("DATABASE_URL is required in production");
  }
  process.env.DATABASE_URL = "file:./dev.db";
}

export const prisma = new PrismaClient();
