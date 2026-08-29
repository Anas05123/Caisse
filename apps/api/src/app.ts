import fs from "node:fs";
import path from "node:path";
import cors from "cors";
import express from "express";

import { config } from "./config.js";
import { errorHandler } from "./lib/errors.js";
import { prisma } from "./lib/prisma.js";
import { authRouter } from "./routes/auth.routes.js";
import { commerceRouter } from "./routes/commerce.routes.js";
import { dashboardRouter } from "./routes/dashboard.routes.js";
import { documentsRouter } from "./routes/documents.routes.js";
import { inventoryRouter } from "./routes/inventory.routes.js";
import { partnersRouter } from "./routes/partners.routes.js";
import { referenceRouter } from "./routes/reference.routes.js";
import { reportsRouter } from "./routes/reports.routes.js";
import { settingsRouter } from "./routes/settings.routes.js";
import { auditRouter } from "./routes/audit.routes.js";
import { einvoicingRouter } from "./routes/einvoicing.routes.js";
import { requireAuth } from "./modules/auth/auth.middleware.js";

function isAllowedOrigin(origin?: string): boolean {
  if (!origin) return true;
  if (config.webOrigin && origin === config.webOrigin) return true;
  if (origin.startsWith("http://localhost:") || origin === "http://localhost") return true;
  if (origin.startsWith("http://127.0.0.1:") || origin === "http://127.0.0.1") return true;
  if (/^http:\/\/192\.168\.\d{1,3}\.\d{1,3}(:\d+)?$/.test(origin)) return true;
  if (/^http:\/\/10\.\d{1,3}\.\d{1,3}\.\d{1,3}(:\d+)?$/.test(origin)) return true;
  if (/^http:\/\/172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}(:\d+)?$/.test(origin)) return true;
  return false;
}

function createRateLimiter(options: { windowMs: number; max: number; message?: string }) {
  const hits = new Map<string, { count: number; resetTime: number }>();

  // Cleanup stale hits every 5 minutes
  setInterval(() => {
    const now = Date.now();
    for (const [key, record] of hits.entries()) {
      if (now > record.resetTime) {
        hits.delete(key);
      }
    }
  }, 5 * 60 * 1000).unref();

  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now();
    const current = hits.get(ip);

    if (!current || now > current.resetTime) {
      hits.set(ip, { count: 1, resetTime: now + options.windowMs });
      return next();
    }

    current.count += 1;
    if (current.count > options.max) {
      res.status(429).json({
        message: options.message || "Trop de requêtes, veuillez patienter quelques secondes.",
      });
      return;
    }

    next();
  };
}

export const app = express();

// Multi-PC LAN CORS configuration
app.use(
  cors({
    origin: (origin, callback) => {
      if (isAllowedOrigin(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  }),
);

// Global API rate limiting (600 requests / minute per client PC)
const globalRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 600,
  message: "Limite de requêtes atteinte sur ce poste. Veuillez patienter.",
});

// Heavy operations rate limiting (15 bulk imports / minute per client PC)
const heavyImportRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 15,
  message: "Un import est déjà en cours ou trop d'imports consécutifs. Veuillez patienter.",
});

app.use(globalRateLimiter);
app.use("/api/products/import", heavyImportRateLimiter);
app.use(express.json({ limit: "15mb" }));

app.get("/health", async (_req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      status: "ok",
      app: config.appName,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

const updatesPath = path.resolve(process.cwd(), "updates");
if (!fs.existsSync(updatesPath)) {
  fs.mkdirSync(updatesPath, { recursive: true });
}
app.use("/updates", express.static(updatesPath));

app.use("/api/auth", authRouter);
app.use("/api/dashboard", requireAuth, dashboardRouter);
app.use("/api", requireAuth, partnersRouter);
app.use("/api", requireAuth, referenceRouter);
app.use("/api", requireAuth, inventoryRouter);
app.use("/api", requireAuth, commerceRouter);
app.use("/api", requireAuth, documentsRouter);
app.use("/api/settings", requireAuth, settingsRouter);
app.use("/api/reports", requireAuth, reportsRouter);
app.use("/api/einvoicing", requireAuth, einvoicingRouter);
app.use("/api", requireAuth, auditRouter);

app.use(errorHandler);
