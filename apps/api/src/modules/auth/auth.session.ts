import crypto from "node:crypto";

import { AppError } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import { toIsoString } from "../../lib/serialize.js";

const SESSION_DURATION_DAYS = 14;

export async function createSession(userId: string) {
  const sessionToken = crypto.randomBytes(48).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000);

  await prisma.appSession.create({
    data: {
      userId,
      sessionToken,
      expiresAt,
    },
  });

  return {
    token: sessionToken,
    expiresAt: toIsoString(expiresAt),
  };
}

export async function getSessionUser(sessionToken: string) {
  const session = await prisma.appSession.findFirst({
    where: {
      sessionToken,
      revokedAt: null,
      expiresAt: {
        gt: new Date(),
      },
    },
    include: {
      user: {
        include: {
          role: {
            include: {
              permissions: {
                include: {
                  permission: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!session || !session.user.isActive) {
    throw new AppError(401, "Session is invalid or expired");
  }

  return {
    token: sessionToken,
    user: {
      id: session.user.id,
      fullName: session.user.fullName,
      email: session.user.email,
      isActive: session.user.isActive,
      roleId: session.user.roleId,
      roleName: session.user.role.name,
      permissions: session.user.role.permissions.map((entry) => entry.permission.code).sort(),
      lastLoginAt: toIsoString(session.user.lastLoginAt),
      createdAt: session.user.createdAt.toISOString(),
    },
  };
}

export async function revokeSession(sessionToken: string) {
  await prisma.appSession.updateMany({
    where: {
      sessionToken,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });
}

export async function purgeExpiredSessions() {
  return prisma.appSession.deleteMany({
    where: {
      OR: [
        { expiresAt: { lt: new Date() } },
        { revokedAt: { not: null } },
      ],
    },
  });
}
