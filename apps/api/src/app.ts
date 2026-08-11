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
import { requireAuth } from "./modules/auth/auth.middleware.js";

export const app = express();

// Accept development origins (both vite default ports) and allow non-browser requests
app.use(
  cors({
    origin: (origin, callback) => {
      // allow requests with no origin (curl, server-to-server)
      if (!origin) return callback(null, true);
      const allowed = [config.webOrigin, "http://localhost:5173", "http://localhost:5174"]
        .filter(Boolean);
      if (allowed.includes(origin)) return callback(null, true);
      return callback(new Error("Not allowed by CORS"));
    },
  }),
);
app.use(express.json());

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

app.use("/api/auth", authRouter);
app.use("/api/dashboard", requireAuth, dashboardRouter);
app.use("/api", requireAuth, partnersRouter);
app.use("/api", requireAuth, referenceRouter);
app.use("/api", requireAuth, inventoryRouter);
app.use("/api", requireAuth, commerceRouter);
app.use("/api", requireAuth, documentsRouter);
app.use("/api/settings", requireAuth, settingsRouter);
app.use("/api/reports", requireAuth, reportsRouter);

app.use(errorHandler);
