import dotenv from "dotenv";
dotenv.config();
import { PrismaClient } from "@prisma/client";

declare global {
  // eslint-disable-next-line no-var
  var __grossistePrisma__: PrismaClient | undefined;
}

export const prisma =
  globalThis.__grossistePrisma__ ??
  new PrismaClient({
    log: process.env.DEBUG_PRISMA === "true" ? ["query", "warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.__grossistePrisma__ = prisma;
}
