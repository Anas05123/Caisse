import { Router } from "express";

import { asyncHandler } from "../lib/errors.js";
import { parseBody, parseQuery } from "../lib/http.js";
import { requireAuth, requirePermission } from "../modules/auth/auth.middleware.js";
import {
  categoryInputSchema,
  listQuerySchema,
  roleInputSchema,
  userCreateSchema,
  userUpdateSchema,
  warehouseInputSchema,
} from "../modules/reference/reference.schemas.js";
import {
  createCategory,
  createRole,
  createUser,
  createWarehouse,
  deleteCategory,
  deleteRole,
  deleteWarehouse,
  listCategories,
  listRoles,
  listUsers,
  listWarehouses,
  updateCategory,
  updateRole,
  updateUser,
  updateWarehouse,
} from "../modules/reference/reference.service.js";

export const referenceRouter = Router();

referenceRouter.get(
  "/roles",
  requireAuth,
  requirePermission("roles.manage"),
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, listQuerySchema);
    response.json(await listRoles(query.search));
  }),
);

referenceRouter.post(
  "/roles",
  requireAuth,
  requirePermission("roles.manage"),
  asyncHandler(async (request, response) => {
    const input = parseBody(request, roleInputSchema);
    response.status(201).json(await createRole(input));
  }),
);

referenceRouter.put(
  "/roles/:id",
  requireAuth,
  requirePermission("roles.manage"),
  asyncHandler(async (request, response) => {
    const input = parseBody(request, roleInputSchema);
    response.json(await updateRole(String(request.params.id), input));
  }),
);

referenceRouter.delete(
  "/roles/:id",
  requireAuth,
  requirePermission("roles.manage"),
  asyncHandler(async (request, response) => {
    await deleteRole(String(request.params.id));
    response.status(204).send();
  }),
);

referenceRouter.get(
  "/users",
  requireAuth,
  requirePermission("users.manage"),
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, listQuerySchema);
    response.json(await listUsers(query.search));
  }),
);

referenceRouter.post(
  "/users",
  requireAuth,
  requirePermission("users.manage"),
  asyncHandler(async (request, response) => {
    const input = parseBody(request, userCreateSchema);
    response.status(201).json(await createUser(input));
  }),
);

referenceRouter.put(
  "/users/:id",
  requireAuth,
  requirePermission("users.manage"),
  asyncHandler(async (request, response) => {
    const input = parseBody(request, userUpdateSchema);
    response.json(await updateUser(String(request.params.id), input));
  }),
);

referenceRouter.get(
  "/categories",
  requireAuth,
  requirePermission("categories.manage"),
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, listQuerySchema);
    response.json(await listCategories(query.search));
  }),
);

referenceRouter.post(
  "/categories",
  requireAuth,
  requirePermission("categories.manage"),
  asyncHandler(async (request, response) => {
    const input = parseBody(request, categoryInputSchema);
    response.status(201).json(await createCategory(input));
  }),
);

referenceRouter.put(
  "/categories/:id",
  requireAuth,
  requirePermission("categories.manage"),
  asyncHandler(async (request, response) => {
    const input = parseBody(request, categoryInputSchema);
    response.json(await updateCategory(String(request.params.id), input));
  }),
);

referenceRouter.delete(
  "/categories/:id",
  requireAuth,
  requirePermission("categories.manage"),
  asyncHandler(async (request, response) => {
    await deleteCategory(String(request.params.id));
    response.status(204).send();
  }),
);

referenceRouter.get(
  "/warehouses",
  requireAuth,
  requirePermission("warehouses.manage"),
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, listQuerySchema);
    response.json(await listWarehouses(query.search));
  }),
);

referenceRouter.post(
  "/warehouses",
  requireAuth,
  requirePermission("warehouses.manage"),
  asyncHandler(async (request, response) => {
    const input = parseBody(request, warehouseInputSchema);
    response.status(201).json(await createWarehouse(input));
  }),
);

referenceRouter.put(
  "/warehouses/:id",
  requireAuth,
  requirePermission("warehouses.manage"),
  asyncHandler(async (request, response) => {
    const input = parseBody(request, warehouseInputSchema);
    response.json(await updateWarehouse(String(request.params.id), input));
  }),
);

referenceRouter.delete(
  "/warehouses/:id",
  requireAuth,
  requirePermission("warehouses.manage"),
  asyncHandler(async (request, response) => {
    await deleteWarehouse(String(request.params.id));
    response.status(204).send();
  }),
);
