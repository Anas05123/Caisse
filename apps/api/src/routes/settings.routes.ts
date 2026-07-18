import { Router } from "express";

import { asyncHandler } from "../lib/errors.js";
import { parseBody } from "../lib/http.js";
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
  asyncHandler(async (_request, response) => {
    response.json(await getCompanyProfile());
  }),
);

settingsRouter.put(
  "/company-profile",
  asyncHandler(async (request, response) => {
    const input = parseBody(request, companyProfileInputSchema);
    response.json(await updateCompanyProfile(input));
  }),
);

settingsRouter.get(
  "/fiscal-settings",
  asyncHandler(async (_request, response) => {
    response.json(await getFiscalSettings());
  }),
);

settingsRouter.put(
  "/fiscal-settings",
  asyncHandler(async (request, response) => {
    const input = parseBody(request, fiscalSettingsInputSchema);
    response.json(await updateFiscalSettings(input));
  }),
);
