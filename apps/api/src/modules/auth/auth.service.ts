import bcrypt from "bcryptjs";

import { AppError } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import { toIsoString } from "../../lib/serialize.js";
import { createSession } from "./auth.session.js";
import { recordAuditLog, type AuditContext } from "../audit/audit.service.js";

function normalizeLoginIdentifier(identifier: string) {
  const value = identifier.trim();
  const lower = value.toLowerCase();

  if (["admin", "administrator", "system administrator"].includes(lower)) {
    return "admin@grossiste.local";
  }

  return value;
}

export async function login(identifier: string, password: string, ctx?: AuditContext) {
  const normalizedIdentifier = normalizeLoginIdentifier(identifier);
  const lowerIdentifier = normalizedIdentifier.toLowerCase();
  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { email: lowerIdentifier },
        { fullName: { equals: normalizedIdentifier, mode: "insensitive" } },
      ],
    },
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
  });

  if (!user || !user.isActive) {
    throw new AppError(401, "Identifiant ou mot de passe incorrect");
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);

  if (!isValid) {
    throw new AppError(401, "Identifiant ou mot de passe incorrect");
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  const session = await createSession(user.id);

  if (ctx) {
    await recordAuditLog(
      {
        userId: user.id,
        userFullName: user.fullName,
        userEmail: user.email,
        clientIp: ctx.clientIp,
        clientHost: ctx.clientHost,
      },
      {
        action: "USER_LOGIN",
        entityType: "User",
        entityId: user.id,
        entityLabel: user.fullName,
        details: `Connexion réussie depuis le poste ${ctx.clientHost || ctx.clientIp}`,
      },
    );
  }

  return {
    token: session.token,
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      isActive: user.isActive,
      roleId: user.roleId,
      roleName: user.role.name,
      permissions: user.role.permissions.map((entry) => entry.permission.code).sort(),
      lastLoginAt: toIsoString(new Date()),
      createdAt: user.createdAt.toISOString(),
    },
  };
}
