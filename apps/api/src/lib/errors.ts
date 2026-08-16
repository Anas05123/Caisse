import fs from "node:fs";
import path from "node:path";
import { Prisma } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

function appendErrorLog(request: Request, statusCode: number, error: Error) {
  try {
    const logsDir = path.resolve(process.cwd(), "logs");
    if (!fs.existsSync(logsDir)) {
      fs.mkdirSync(logsDir, { recursive: true });
    }
    const logFile = path.join(logsDir, "api-error.log");
    const timestamp = new Date().toISOString();
    const ip = request.ip || request.socket.remoteAddress || "unknown";
    const line = `[${timestamp}] [${request.method} ${request.originalUrl || request.url}] [IP: ${ip}] [Status: ${statusCode}] ${error.name}: ${error.message}\n${error.stack || ""}\n---\n`;
    fs.appendFileSync(logFile, line, "utf8");
  } catch (err) {
    console.error("Failed to write to api-error.log:", err);
  }
}

export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export function notFound(message: string) {
  return new AppError(404, message);
}

export function badRequest(message: string, details?: unknown) {
  return new AppError(400, message, details);
}

export function asyncHandler(
  handler: (request: Request, response: Response, next: NextFunction) => Promise<void>,
) {
  return (request: Request, response: Response, next: NextFunction) => {
    void handler(request, response, next).catch(next);
  };
}

export function errorHandler(
  error: Error,
  request: Request,
  response: Response,
  _next: NextFunction,
) {
  if (error instanceof AppError) {
    if (error.statusCode >= 500) {
      appendErrorLog(request, error.statusCode, error);
    }
    response.status(error.statusCode).json({
      message: error.message,
      details: error.details ?? null,
    });
    return;
  }

  if (error instanceof ZodError) {
    response.status(422).json({
      message: "Validation failed",
      details: error.flatten(),
    });
    return;
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    appendErrorLog(request, 400, error);
    response.status(400).json({
      message: "Database request failed",
      details: error.message,
    });
    return;
  }

  if (error instanceof Prisma.PrismaClientInitializationError) {
    appendErrorLog(request, 503, error);
    response.status(503).json({
      message: "Database is not available",
      details: error.message,
    });
    return;
  }

  appendErrorLog(request, 500, error);
  response.status(500).json({
    message: "Unexpected server error",
    details: error.message,
  });
}
