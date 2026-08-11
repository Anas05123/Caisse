import { Router } from "express";

import { asyncHandler } from "../lib/errors.js";
import { parseBody } from "../lib/http.js";
import { requireAuth, requirePermission } from "../modules/auth/auth.middleware.js";
import { fiscalSettingsInputSchema, companyProfileInputSchema } from "../modules/settings/settings.schemas.js";
import {
  getCompanyProfile,
  getFiscalSettings,
  updateCompanyProfile,
  updateFiscalSettings,
} from "../modules/settings/settings.service.js";

export const settingsRouter = Router();

settingsRouter.get(
  "/company-profile",
  requireAuth,
  requirePermission("settings.manage"),
  asyncHandler(async (_request, response) => {
    response.json(await getCompanyProfile());
  }),
);

settingsRouter.put(
  "/company-profile",
  requireAuth,
  requirePermission("settings.manage"),
  asyncHandler(async (request, response) => {
    const input = parseBody(request, companyProfileInputSchema);
    response.json(await updateCompanyProfile(input));
  }),
);

settingsRouter.get(
  "/fiscal-settings",
  requireAuth,
  requirePermission("settings.manage"),
  asyncHandler(async (_request, response) => {
    response.json(await getFiscalSettings());
  }),
);

settingsRouter.put(
  "/fiscal-settings",
  requireAuth,
  requirePermission("settings.manage"),
  asyncHandler(async (request, response) => {
    const input = parseBody(request, fiscalSettingsInputSchema);
    response.json(await updateFiscalSettings(input));
  }),
);
