import { Router } from "express";

import { asyncHandler } from "../lib/errors.js";
import { parseBody, parseQuery } from "../lib/http.js";
import { requireAuth, requirePermission } from "../modules/auth/auth.middleware.js";
import type { AuthenticatedRequest } from "../modules/auth/auth.types.js";
import { extractAuditContext } from "../modules/audit/audit.service.js";
import {
  inventoryListQuerySchema,
  productImportSchema,
  productInputSchema,
  stockAdjustmentSchema,
  stockInventorySessionSchema,
  stockMovementBatchSchema,
  stockTransferSchema,
} from "../modules/inventory/inventory.schemas.js";
import {
  adjustStock,
  createInventoryAdjustmentSession,
  createProduct,
  createStockMovementBatch,
  createStockTransfer,
  deleteProduct,
  exportProductsCsv,
  getStockSummary,
  importProducts,
  listProducts,
  listStockLevels,
  listStockMovements,
  updateProduct,
} from "../modules/inventory/inventory.service.js";

export const inventoryRouter = Router();

inventoryRouter.get(
  "/products",
  requireAuth,
  requirePermission("products.manage"),
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, inventoryListQuerySchema);
    response.json(await listProducts(query.search));
  }),
);

inventoryRouter.post(
  "/products",
  requireAuth,
  requirePermission("products.manage"),
  asyncHandler(async (request, response) => {
    const input = parseBody(request, productInputSchema);
    response.status(201).json(await createProduct(input, extractAuditContext(request)));
  }),
);

inventoryRouter.put(
  "/products/:id",
  requireAuth,
  requirePermission("products.manage"),
  asyncHandler(async (request, response) => {
    const input = parseBody(request, productInputSchema);
    response.json(await updateProduct(String(request.params.id), input, extractAuditContext(request)));
  }),
);

inventoryRouter.post(
  "/products/import",
  requireAuth,
  requirePermission("products.manage"),
  asyncHandler(async (request, response) => {
    const input = parseBody(request, productImportSchema);
    response.status(201).json(await importProducts(input.rows));
  }),
);

inventoryRouter.get(
  "/products/export/csv",
  requireAuth,
  requirePermission("products.manage"),
  asyncHandler(async (_request, response) => {
    const csv = await exportProductsCsv();
    response.setHeader("Content-Type", "text/csv; charset=utf-8");
    response.setHeader("Content-Disposition", 'attachment; filename="products-export.csv"');
    response.send(csv);
  }),
);

inventoryRouter.delete(
  "/products/:id",
  requireAuth,
  requirePermission("products.manage"),
  asyncHandler(async (request, response) => {
    await deleteProduct(String(request.params.id));
    response.status(204).send();
  }),
);

inventoryRouter.get(
  "/stock-summary",
  requireAuth,
  requirePermission("stock.manage"),
  asyncHandler(async (_request, response) => {
    response.json(await getStockSummary());
  }),
);

inventoryRouter.get(
  "/stock-levels",
  requireAuth,
  requirePermission("stock.manage"),
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, inventoryListQuerySchema);
    response.json(await listStockLevels(query));
  }),
);

inventoryRouter.get(
  "/stock-movements",
  requireAuth,
  requirePermission("stock.manage"),
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, inventoryListQuerySchema);
    response.json(
      await listStockMovements({
        search: query.search,
        warehouseId: query.warehouseId,
        productId: query.productId,
      }),
    );
  }),
);

inventoryRouter.post(
  "/stock-adjustments",
  requireAuth,
  requirePermission("stock.manage"),
  asyncHandler(async (request, response) => {
    const input = parseBody(request, stockAdjustmentSchema);
    response.status(201).json(await adjustStock({ ...input, createdById: (request as AuthenticatedRequest).auth?.user.id ?? null }));
  }),
);

inventoryRouter.post(
  "/stock-movements/batch",
  requireAuth,
  requirePermission("stock.manage"),
  asyncHandler(async (request, response) => {
    const input = parseBody(request, stockMovementBatchSchema);
    response.status(201).json(await createStockMovementBatch({ ...input, createdById: (request as AuthenticatedRequest).auth?.user.id ?? null }));
  }),
);

inventoryRouter.post(
  "/stock-transfers",
  requireAuth,
  requirePermission("stock.manage"),
  asyncHandler(async (request, response) => {
    const input = parseBody(request, stockTransferSchema);
    response.status(201).json(await createStockTransfer({ ...input, createdById: (request as AuthenticatedRequest).auth?.user.id ?? null }));
  }),
);

inventoryRouter.post(
  "/stock-inventory",
  requireAuth,
  requirePermission("stock.manage"),
  asyncHandler(async (request, response) => {
    const input = parseBody(request, stockInventorySessionSchema);
    response.status(201).json(await createInventoryAdjustmentSession({ ...input, createdById: (request as AuthenticatedRequest).auth?.user.id ?? null }));
  }),
);
