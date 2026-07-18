import type { NextFunction, Response } from "express";

import { AppError } from "../../lib/errors.js";
import { getSessionUser } from "./auth.session.js";
import type { AuthenticatedRequest } from "./auth.types.js";

export async function requireAuth(
  request: AuthenticatedRequest,
  _response: Response,
  next: NextFunction,
) {
  try {
    const authorization = request.headers.authorization;
    const queryToken = typeof request.query.authToken === "string" ? request.query.authToken : null;
    const headerToken = authorization?.startsWith("Bearer ")
      ? authorization.slice("Bearer ".length).trim()
      : null;
    const token = headerToken ?? queryToken;

    if (!token) {
      throw new AppError(401, "Authentication required");
    }
    request.auth = await getSessionUser(token);
    next();
  } catch (error) {
    next(error);
  }
}
