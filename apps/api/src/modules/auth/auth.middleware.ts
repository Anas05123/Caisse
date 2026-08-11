import type { NextFunction, RequestHandler, Response } from "express";

import { AppError } from "../../lib/errors.js";
import { getSessionUser } from "./auth.session.js";
import type { AuthenticatedRequest } from "./auth.types.js";

function extractBearerToken(request: AuthenticatedRequest) {
  const authorization = request.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    return null;
  }

  const token = authorization.slice("Bearer ".length).trim();
  return token.length > 0 ? token : null;
}

export async function requireAuth(
  request: AuthenticatedRequest,
  _response: Response,
  next: NextFunction,
) {
  try {
    const token = extractBearerToken(request);

    if (!token) {
      throw new AppError(401, "Authentication required");
    }
    request.auth = await getSessionUser(token);
    next();
  } catch (error) {
    next(error);
  }
}

function createPermissionGuard(
  permissions: string[],
  mode: "all" | "any",
): RequestHandler {
  return (request, _response, next) => {
    try {
      const auth = (request as AuthenticatedRequest).auth;

      if (!auth) {
        throw new AppError(401, "Authentication required");
      }

      const granted = auth.user.permissions ?? [];
      const isAllowed = mode === "all"
        ? permissions.every((permission) => granted.includes(permission))
        : permissions.some((permission) => granted.includes(permission));

      if (!isAllowed) {
        throw new AppError(403, "You do not have permission to perform this action");
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

export function requirePermission(permission: string) {
  return createPermissionGuard([permission], "all");
}

export function requireAnyPermission(permissions: string[]) {
  return createPermissionGuard(permissions, "any");
}
