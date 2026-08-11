import { Router } from "express";

import { asyncHandler } from "../lib/errors.js";
import { parseBody, parseQuery } from "../lib/http.js";
import {
  createPaymentReceiptPdf,
  createPurchaseInvoicePdf,
  createSalesInvoicePdf,
} from "../lib/reporting.js";
import { requireAnyPermission, requireAuth, requirePermission } from "../modules/auth/auth.middleware.js";
import type { AuthenticatedRequest } from "../modules/auth/auth.types.js";
import {
  commerceListQuerySchema,
  paymentCreateSchema,
  purchaseInvoiceCreateSchema,
  salesInvoiceCreateSchema,
} from "../modules/commerce/commerce.schemas.js";
import {
  createPayment,
  createPurchaseInvoice,
  createSalesInvoice,
  getPurchaseInvoiceById,
  listPaymentMethods,
  listPayments,
  listPurchaseInvoices,
  listSalesInvoices,
  validatePurchaseInvoice,
  validateSalesInvoice,
} from "../modules/commerce/commerce.service.js";

export const commerceRouter = Router();

commerceRouter.get(
  "/payment-methods",
  requireAuth,
  requireAnyPermission(["payments.manage", "sales.manage", "purchases.manage"]),
  asyncHandler(async (_request, response) => {
    response.json(await listPaymentMethods());
  }),
);

commerceRouter.get(
  "/purchase-invoices",
  requireAuth,
  requirePermission("purchases.manage"),
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, commerceListQuerySchema);
    response.json(
      await listPurchaseInvoices({
        search: query.search,
        supplierId: query.supplierId,
        warehouseId: query.warehouseId,
        status: query.status,
        paymentStatus: query.paymentStatus,
      }),
    );
  }),
);

commerceRouter.post(
  "/purchase-invoices",
  requireAuth,
  requirePermission("purchases.manage"),
  asyncHandler(async (request, response) => {
    const input = parseBody(request, purchaseInvoiceCreateSchema);
    response.status(201).json(
      await createPurchaseInvoice({
        ...input,
        createdById: (request as AuthenticatedRequest).auth?.user.id ?? null,
      }),
    );
  }),
);

commerceRouter.post(
  "/purchase-invoices/:id/validate",
  requireAuth,
  requirePermission("purchases.manage"),
  asyncHandler(async (request, response) => {
    response.json(
      await validatePurchaseInvoice(
        String(request.params.id),
        (request as AuthenticatedRequest).auth?.user.id ?? null,
      ),
    );
  }),
);

commerceRouter.get(
  "/purchase-invoices/:id",
  requireAuth,
  requirePermission("purchases.manage"),
  asyncHandler(async (request, response) => {
    response.json(await getPurchaseInvoiceById(String(request.params.id)));
  }),
);

commerceRouter.get(
  "/purchase-invoices/:id/pdf",
  requireAuth,
  requirePermission("purchases.manage"),
  asyncHandler(async (request, response) => {
    const pdf = await createPurchaseInvoicePdf(String(request.params.id));
    response.setHeader("Content-Type", "application/pdf");
    response.setHeader("Content-Disposition", `attachment; filename="purchase-invoice-${String(request.params.id)}.pdf"`);
    response.send(pdf);
  }),
);

commerceRouter.get(
  "/sales-invoices",
  requireAuth,
  requirePermission("sales.manage"),
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, commerceListQuerySchema);
    response.json(
      await listSalesInvoices({
        search: query.search,
        clientId: query.clientId,
        warehouseId: query.warehouseId,
        status: query.status,
        paymentStatus: query.paymentStatus,
      }),
    );
  }),
);

commerceRouter.post(
  "/sales-invoices",
  requireAuth,
  requirePermission("sales.manage"),
  asyncHandler(async (request, response) => {
    const input = parseBody(request, salesInvoiceCreateSchema);
    response.status(201).json(
      await createSalesInvoice({
        ...input,
        createdById: (request as AuthenticatedRequest).auth?.user.id ?? null,
      }),
    );
  }),
);

commerceRouter.post(
  "/sales-invoices/:id/validate",
  requireAuth,
  requirePermission("sales.manage"),
  asyncHandler(async (request, response) => {
    response.json(
      await validateSalesInvoice(
        String(request.params.id),
        (request as AuthenticatedRequest).auth?.user.id ?? null,
      ),
    );
  }),
);

commerceRouter.get(
  "/sales-invoices/:id/pdf",
  requireAuth,
  requirePermission("sales.manage"),
  asyncHandler(async (request, response) => {
    const pdf = await createSalesInvoicePdf(String(request.params.id));
    response.setHeader("Content-Type", "application/pdf");
    response.setHeader("Content-Disposition", `attachment; filename="sales-invoice-${String(request.params.id)}.pdf"`);
    response.send(pdf);
  }),
);

commerceRouter.get(
  "/payments",
  requireAuth,
  requirePermission("payments.manage"),
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, commerceListQuerySchema);
    response.json(
      await listPayments({
        search: query.search,
        direction: query.direction,
        clientId: query.clientId,
        supplierId: query.supplierId,
      }),
    );
  }),
);

commerceRouter.post(
  "/payments",
  requireAuth,
  requirePermission("payments.manage"),
  asyncHandler(async (request, response) => {
    const input = parseBody(request, paymentCreateSchema);
    response.status(201).json(
      await createPayment({
        ...input,
        createdById: (request as AuthenticatedRequest).auth?.user.id ?? null,
      }),
    );
  }),
);

commerceRouter.get(
  "/payments/:id/pdf",
  requireAuth,
  requirePermission("payments.manage"),
  asyncHandler(async (request, response) => {
    const pdf = await createPaymentReceiptPdf(String(request.params.id));
    response.setHeader("Content-Type", "application/pdf");
    response.setHeader("Content-Disposition", `attachment; filename="payment-receipt-${String(request.params.id)}.pdf"`);
    response.send(pdf);
  }),
);
