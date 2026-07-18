import bcrypt from "bcryptjs";

import { badRequest, notFound } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import { toIsoString } from "../../lib/serialize.js";

function contains(search?: string) {
  return search ? { contains: search, mode: "insensitive" as const } : undefined;
}

export async function listRoles(search?: string) {
  const roles = await prisma.role.findMany({
    where: search
      ? {
          OR: [
            { code: contains(search) },
            { name: contains(search) },
            { description: contains(search) },
          ],
        }
      : undefined,
    include: {
      _count: {
        select: { users: true },
      },
    },
    orderBy: [{ isSystem: "desc" }, { name: "asc" }],
  });

  return roles.map((role) => ({
    id: role.id,
    code: role.code,
    name: role.name,
    description: role.description,
    isSystem: role.isSystem,
    userCount: role._count.users,
  }));
}

export async function createRole(input: {
  code: string;
  name: string;
  description?: string | null;
}) {
  return prisma.role.create({
    data: {
      code: input.code,
      name: input.name,
      description: input.description ?? null,
    },
  });
}

export async function updateRole(
  id: string,
  input: {
    code: string;
    name: string;
    description?: string | null;
  },
) {
  const existing = await prisma.role.findUnique({ where: { id } });

  if (!existing) {
    throw notFound("Role not found");
  }

  return prisma.role.update({
    where: { id },
    data: {
      code: input.code,
      name: input.name,
      description: input.description ?? null,
    },
  });
}

export async function deleteRole(id: string) {
  const role = await prisma.role.findUnique({
    where: { id },
    include: { _count: { select: { users: true } } },
  });

  if (!role) {
    throw notFound("Role not found");
  }

  if (role.isSystem) {
    throw badRequest("System roles cannot be deleted");
  }

  if (role._count.users > 0) {
    throw badRequest("Role still has assigned users");
  }

  await prisma.role.delete({ where: { id } });
}

export async function listUsers(search?: string) {
  const users = await prisma.user.findMany({
    where: search
      ? {
          OR: [
            { fullName: contains(search) },
            { email: contains(search) },
            { role: { name: contains(search) } },
          ],
        }
      : undefined,
    include: { role: true },
    orderBy: [{ isActive: "desc" }, { fullName: "asc" }],
  });

  return users.map((user) => ({
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    isActive: user.isActive,
    roleId: user.roleId,
    roleName: user.role.name,
    lastLoginAt: toIsoString(user.lastLoginAt),
    createdAt: user.createdAt.toISOString(),
  }));
}

export async function createUser(input: {
  fullName: string;
  email: string;
  password: string;
  roleId: string;
  isActive: boolean;
}) {
  const role = await prisma.role.findUnique({ where: { id: input.roleId } });

  if (!role) {
    throw badRequest("Selected role does not exist");
  }

  const passwordHash = await bcrypt.hash(input.password, 10);

  return prisma.user.create({
    data: {
      fullName: input.fullName,
      email: input.email.toLowerCase(),
      passwordHash,
      roleId: input.roleId,
      isActive: input.isActive,
    },
  });
}

export async function updateUser(
  id: string,
  input: {
    fullName: string;
    email: string;
    password?: string;
    roleId: string;
    isActive: boolean;
  },
) {
  const existing = await prisma.user.findUnique({ where: { id } });

  if (!existing) {
    throw notFound("User not found");
  }

  const passwordHash = input.password ? await bcrypt.hash(input.password, 10) : existing.passwordHash;

  return prisma.user.update({
    where: { id },
    data: {
      fullName: input.fullName,
      email: input.email.toLowerCase(),
      passwordHash,
      roleId: input.roleId,
      isActive: input.isActive,
    },
  });
}

export async function listCategories(search?: string) {
  const categories = await prisma.category.findMany({
    where: search
      ? {
          OR: [{ code: contains(search) }, { name: contains(search) }, { description: contains(search) }],
        }
      : undefined,
    include: {
      _count: {
        select: { products: true },
      },
    },
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
  });

  return categories.map((category) => ({
    id: category.id,
    code: category.code,
    name: category.name,
    description: category.description,
    isActive: category.isActive,
    productCount: category._count.products,
  }));
}

export async function createCategory(input: {
  code: string;
  name: string;
  description?: string | null;
  isActive: boolean;
}) {
  return prisma.category.create({
    data: {
      code: input.code,
      name: input.name,
      description: input.description ?? null,
      isActive: input.isActive,
    },
  });
}

export async function updateCategory(
  id: string,
  input: {
    code: string;
    name: string;
    description?: string | null;
    isActive: boolean;
  },
) {
  const existing = await prisma.category.findUnique({ where: { id } });

  if (!existing) {
    throw notFound("Category not found");
  }

  return prisma.category.update({
    where: { id },
    data: {
      code: input.code,
      name: input.name,
      description: input.description ?? null,
      isActive: input.isActive,
    },
  });
}

export async function deleteCategory(id: string) {
  const category = await prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { products: true } } },
  });

  if (!category) {
    throw notFound("Category not found");
  }

  if (category._count.products > 0) {
    throw badRequest("Category still has products assigned");
  }

  await prisma.category.delete({ where: { id } });
}

export async function listWarehouses(search?: string) {
  const warehouses = await prisma.warehouse.findMany({
    where: search
      ? {
          OR: [{ code: contains(search) }, { name: contains(search) }, { location: contains(search) }],
        }
      : undefined,
    include: {
      _count: {
        select: { stockLevels: true },
      },
    },
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
  });

  return warehouses.map((warehouse) => ({
    id: warehouse.id,
    code: warehouse.code,
    name: warehouse.name,
    location: warehouse.location,
    notes: warehouse.notes,
    isActive: warehouse.isActive,
    itemCount: warehouse._count.stockLevels,
  }));
}

export async function createWarehouse(input: {
  code: string;
  name: string;
  location?: string | null;
  notes?: string | null;
  isActive: boolean;
}) {
  return prisma.warehouse.create({
    data: {
      code: input.code,
      name: input.name,
      location: input.location ?? null,
      notes: input.notes ?? null,
      isActive: input.isActive,
    },
  });
}

export async function updateWarehouse(
  id: string,
  input: {
    code: string;
    name: string;
    location?: string | null;
    notes?: string | null;
    isActive: boolean;
  },
) {
  const existing = await prisma.warehouse.findUnique({ where: { id } });

  if (!existing) {
    throw notFound("Warehouse not found");
  }

  return prisma.warehouse.update({
    where: { id },
    data: {
      code: input.code,
      name: input.name,
      location: input.location ?? null,
      notes: input.notes ?? null,
      isActive: input.isActive,
    },
  });
}

export async function deleteWarehouse(id: string) {
  const warehouse = await prisma.warehouse.findUnique({
    where: { id },
    include: {
      _count: {
        select: { stockLevels: true, movements: true },
      },
    },
  });

  if (!warehouse) {
    throw notFound("Warehouse not found");
  }

  if (warehouse._count.stockLevels > 0 || warehouse._count.movements > 0) {
    throw badRequest("Warehouse has stock data and cannot be deleted");
  }

  await prisma.warehouse.delete({ where: { id } });
}
