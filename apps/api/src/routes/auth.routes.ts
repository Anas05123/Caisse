import { Router } from "express";

import { asyncHandler } from "../lib/errors.js";
import { parseBody } from "../lib/http.js";
import { requireAuth } from "../modules/auth/auth.middleware.js";
import { loginSchema } from "../modules/auth/auth.schemas.js";
import { revokeSession } from "../modules/auth/auth.session.js";
import { login } from "../modules/auth/auth.service.js";
import type { AuthenticatedRequest } from "../modules/auth/auth.types.js";
import { extractAuditContext } from "../modules/audit/audit.service.js";

export const authRouter = Router();

authRouter.post(
  "/login",
  asyncHandler(async (request, response) => {
    const input = parseBody(request, loginSchema);
    const result = await login(input.identifier ?? input.email!, input.password, extractAuditContext(request));
    response.json(result);
  }),
);

authRouter.get(
  "/me",
  requireAuth,
  asyncHandler(async (request, response) => {
    response.json((request as AuthenticatedRequest).auth);
  }),
);

authRouter.post(
  "/logout",
  requireAuth,
  asyncHandler(async (request, response) => {
    const auth = (request as AuthenticatedRequest).auth;
    await revokeSession(auth!.token);
    response.status(204).send();
  }),
);
