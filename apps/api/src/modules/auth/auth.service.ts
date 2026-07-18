import bcrypt from "bcryptjs";

import { AppError } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import { toIsoString } from "../../lib/serialize.js";
import { createSession } from "./auth.session.js";

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    include: { role: true },
  });

  if (!user || !user.isActive) {
    throw new AppError(401, "Invalid email or password");
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);

  if (!isValid) {
    throw new AppError(401, "Invalid email or password");
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  const session = await createSession(user.id);

  return {
    token: session.token,
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      isActive: user.isActive,
      roleId: user.roleId,
      roleName: user.role.name,
      lastLoginAt: toIsoString(new Date()),
      createdAt: user.createdAt.toISOString(),
    },
  };
}
