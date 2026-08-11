import { Router } from "express";

import { asyncHandler } from "../lib/errors.js";
import { requireAuth, requirePermission } from "../modules/auth/auth.middleware.js";
import { getDashboardSummary } from "../modules/dashboard/dashboard.service.js";

export const dashboardRouter = Router();

dashboardRouter.get(
  "/summary",
  requireAuth,
  requirePermission("dashboard.view"),
  asyncHandler(async (_request, response) => {
    response.json(await getDashboardSummary());
  }),
);
