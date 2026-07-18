import { Router } from "express";

import { asyncHandler } from "../lib/errors.js";
import { parseBody, parseQuery } from "../lib/http.js";
import { inventoryListQuerySchema, productImportSchema, productInputSchema, stockAdjustmentSchema } from "../modules/inventory/inventory.schemas.js";
import {
  adjustStock,
  createProduct,
  deleteProduct,
  exportProductsCsv,
  importProducts,
  listProducts,
  listStockLevels,
  listStockMovements,
  updateProduct,
} from "../modules/inventory/inventory.service.js";

export const inventoryRouter = Router();

inventoryRouter.get(
  "/products",
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, inventoryListQuerySchema);
    response.json(await listProducts(query.search));
  }),
);

inventoryRouter.post(
  "/products",
  asyncHandler(async (request, response) => {
    const input = parseBody(request, productInputSchema);
    response.status(201).json(await createProduct(input));
  }),
);

inventoryRouter.put(
  "/products/:id",
  asyncHandler(async (request, response) => {
    const input = parseBody(request, productInputSchema);
    response.json(await updateProduct(String(request.params.id), input));
  }),
);

inventoryRouter.post(
  "/products/import",
  asyncHandler(async (request, response) => {
    const input = parseBody(request, productImportSchema);
    response.status(201).json(await importProducts(input.rows));
  }),
);

inventoryRouter.get(
  "/products/export/csv",
  asyncHandler(async (_request, response) => {
    const csv = await exportProductsCsv();
    response.setHeader("Content-Type", "text/csv; charset=utf-8");
    response.setHeader("Content-Disposition", 'attachment; filename="products-export.csv"');
    response.send(csv);
  }),
);

inventoryRouter.delete(
  "/products/:id",
  asyncHandler(async (request, response) => {
    await deleteProduct(String(request.params.id));
    response.status(204).send();
  }),
);

inventoryRouter.get(
  "/stock-levels",
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, inventoryListQuerySchema);
    response.json(await listStockLevels(query));
  }),
);

inventoryRouter.get(
  "/stock-movements",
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
  asyncHandler(async (request, response) => {
    const input = parseBody(request, stockAdjustmentSchema);
    response.status(201).json(await adjustStock(input));
  }),
);
