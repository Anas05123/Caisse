import { Router } from "express";

import { asyncHandler } from "../lib/errors.js";
import { parseBody, parseQuery } from "../lib/http.js";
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
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, listQuerySchema);
    response.json(await listRoles(query.search));
  }),
);

referenceRouter.post(
  "/roles",
  asyncHandler(async (request, response) => {
    const input = parseBody(request, roleInputSchema);
    response.status(201).json(await createRole(input));
  }),
);

referenceRouter.put(
  "/roles/:id",
  asyncHandler(async (request, response) => {
    const input = parseBody(request, roleInputSchema);
    response.json(await updateRole(String(request.params.id), input));
  }),
);

referenceRouter.delete(
  "/roles/:id",
  asyncHandler(async (request, response) => {
    await deleteRole(String(request.params.id));
    response.status(204).send();
  }),
);

referenceRouter.get(
  "/users",
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, listQuerySchema);
    response.json(await listUsers(query.search));
  }),
);

referenceRouter.post(
  "/users",
  asyncHandler(async (request, response) => {
    const input = parseBody(request, userCreateSchema);
    response.status(201).json(await createUser(input));
  }),
);

referenceRouter.put(
  "/users/:id",
  asyncHandler(async (request, response) => {
    const input = parseBody(request, userUpdateSchema);
    response.json(await updateUser(String(request.params.id), input));
  }),
);

referenceRouter.get(
  "/categories",
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, listQuerySchema);
    response.json(await listCategories(query.search));
  }),
);

referenceRouter.post(
  "/categories",
  asyncHandler(async (request, response) => {
    const input = parseBody(request, categoryInputSchema);
    response.status(201).json(await createCategory(input));
  }),
);

referenceRouter.put(
  "/categories/:id",
  asyncHandler(async (request, response) => {
    const input = parseBody(request, categoryInputSchema);
    response.json(await updateCategory(String(request.params.id), input));
  }),
);

referenceRouter.delete(
  "/categories/:id",
  asyncHandler(async (request, response) => {
    await deleteCategory(String(request.params.id));
    response.status(204).send();
  }),
);

referenceRouter.get(
  "/warehouses",
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, listQuerySchema);
    response.json(await listWarehouses(query.search));
  }),
);

referenceRouter.post(
  "/warehouses",
  asyncHandler(async (request, response) => {
    const input = parseBody(request, warehouseInputSchema);
    response.status(201).json(await createWarehouse(input));
  }),
);

referenceRouter.put(
  "/warehouses/:id",
  asyncHandler(async (request, response) => {
    const input = parseBody(request, warehouseInputSchema);
    response.json(await updateWarehouse(String(request.params.id), input));
  }),
);

referenceRouter.delete(
  "/warehouses/:id",
  asyncHandler(async (request, response) => {
    await deleteWarehouse(String(request.params.id));
    response.status(204).send();
  }),
);
