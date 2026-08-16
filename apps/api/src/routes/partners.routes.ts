import { Router } from "express";

import { asyncHandler } from "../lib/errors.js";
import { parseBody, parseQuery } from "../lib/http.js";
import { requireAuth, requirePermission } from "../modules/auth/auth.middleware.js";
import { clientInputSchema, partnerListQuerySchema, supplierInputSchema } from "../modules/partners/partners.schemas.js";
import {
  createClient,
  createSupplier,
  deleteClient,
  deleteSupplier,
  getNextClientCode,
  getNextSupplierCode,
  listClients,
  listSuppliers,
  updateClient,
  updateSupplier,
} from "../modules/partners/partners.service.js";

export const partnersRouter = Router();

partnersRouter.get(
  "/clients/next-code",
  requireAuth,
  requirePermission("clients.manage"),
  asyncHandler(async (_request, response) => {
    response.json(await getNextClientCode());
  }),
);

partnersRouter.get(
  "/clients",
  requireAuth,
  requirePermission("clients.manage"),
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, partnerListQuerySchema);
    response.json(await listClients(query.search));
  }),
);

partnersRouter.post(
  "/clients",
  requireAuth,
  requirePermission("clients.manage"),
  asyncHandler(async (request, response) => {
    const input = parseBody(request, clientInputSchema);
    response.status(201).json(await createClient(input));
  }),
);

partnersRouter.put(
  "/clients/:id",
  requireAuth,
  requirePermission("clients.manage"),
  asyncHandler(async (request, response) => {
    const input = parseBody(request, clientInputSchema);
    response.json(await updateClient(String(request.params.id), input));
  }),
);

partnersRouter.delete(
  "/clients/:id",
  requireAuth,
  requirePermission("clients.manage"),
  asyncHandler(async (request, response) => {
    await deleteClient(String(request.params.id));
    response.status(204).send();
  }),
);

partnersRouter.get(
  "/suppliers/next-code",
  requireAuth,
  requirePermission("suppliers.manage"),
  asyncHandler(async (_request, response) => {
    response.json(await getNextSupplierCode());
  }),
);

partnersRouter.get(
  "/suppliers",
  requireAuth,
  requirePermission("suppliers.manage"),
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, partnerListQuerySchema);
    response.json(await listSuppliers(query.search));
  }),
);

partnersRouter.post(
  "/suppliers",
  requireAuth,
  requirePermission("suppliers.manage"),
  asyncHandler(async (request, response) => {
    const input = parseBody(request, supplierInputSchema);
    response.status(201).json(await createSupplier(input));
  }),
);

partnersRouter.put(
  "/suppliers/:id",
  requireAuth,
  requirePermission("suppliers.manage"),
  asyncHandler(async (request, response) => {
    const input = parseBody(request, supplierInputSchema);
    response.json(await updateSupplier(String(request.params.id), input));
  }),
);

partnersRouter.delete(
  "/suppliers/:id",
  requireAuth,
  requirePermission("suppliers.manage"),
  asyncHandler(async (request, response) => {
    await deleteSupplier(String(request.params.id));
    response.status(204).send();
  }),
);
