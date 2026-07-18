import { Router } from "express";

import { asyncHandler } from "../lib/errors.js";
import { getDashboardSummary } from "../modules/dashboard/dashboard.service.js";

export const dashboardRouter = Router();

dashboardRouter.get(
  "/summary",
  asyncHandler(async (_request, response) => {
    response.json(await getDashboardSummary());
  }),
);
