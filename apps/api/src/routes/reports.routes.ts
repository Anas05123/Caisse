import { Router } from "express";

import { asyncHandler } from "../lib/errors.js";
import {
  createOverviewPdf,
  createOverviewWorkbook,
  createPaymentReportWorkbook,
  createPurchaseReportWorkbook,
  createSalesReportWorkbook,
} from "../lib/reporting.js";
import { parseQuery } from "../lib/http.js";
import { requireAuth, requirePermission } from "../modules/auth/auth.middleware.js";
import {
  getAccountingReport,
  getBalanceReport,
  getDetailedAgingSummary,
  getMonthlyRevenuePurchaseSummary,
  getPaymentReport,
  getPurchaseReport,
  getSalesReport,
  getStockValuationSummary,
} from "../modules/reports/reports.service.js";
import { reportQuerySchema } from "../modules/reports/reports.schemas.js";

export const reportsRouter = Router();

reportsRouter.get(
  "/overview",
  requireAuth,
  requirePermission("accounting.view"),
  asyncHandler(async (_req, res) => {
    res.json({
      generatedAt: new Date().toISOString(),
      exports: {
        pdf: "/api/reports/overview/export/pdf",
        excel: "/api/reports/overview/export/excel",
      },
    });
  }),
);

reportsRouter.get(
  "/overview/export/pdf",
  requireAuth,
  requirePermission("accounting.view"),
  asyncHandler(async (_req, res) => {
    const pdf = await createOverviewPdf();
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", 'attachment; filename="grossiste-overview-report.pdf"');
    res.send(pdf);
  }),
);

reportsRouter.get(
  "/overview/export/excel",
  requireAuth,
  requirePermission("accounting.view"),
  asyncHandler(async (_req, res) => {
    const workbook = await createOverviewWorkbook();
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader("Content-Disposition", 'attachment; filename="grossiste-overview-report.xlsx"');
    res.send(workbook);
  }),
);

reportsRouter.get(
  "/sales",
  requireAuth,
  requirePermission("accounting.view"),
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, reportQuerySchema);
    response.json(await getSalesReport(query));
  }),
);

reportsRouter.get(
  "/purchases",
  requireAuth,
  requirePermission("accounting.view"),
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, reportQuerySchema);
    response.json(await getPurchaseReport(query));
  }),
);

reportsRouter.get(
  "/payments",
  requireAuth,
  requirePermission("accounting.view"),
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, reportQuerySchema);
    response.json(await getPaymentReport(query));
  }),
);

reportsRouter.get(
  "/accounting",
  requireAuth,
  requirePermission("accounting.view"),
  asyncHandler(async (_request, response) => {
    response.json(await getAccountingReport());
  }),
);

reportsRouter.get(
  "/balances",
  requireAuth,
  requirePermission("accounting.view"),
  asyncHandler(async (_request, response) => {
    response.json(await getBalanceReport());
  }),
);

reportsRouter.get(
  "/sales/export/excel",
  requireAuth,
  requirePermission("accounting.view"),
  asyncHandler(async (_req, res) => {
    const workbook = await createSalesReportWorkbook();
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", 'attachment; filename="grossiste-sales-report.xlsx"');
    res.send(workbook);
  }),
);

reportsRouter.get(
  "/purchases/export/excel",
  requireAuth,
  requirePermission("accounting.view"),
  asyncHandler(async (_req, res) => {
    const workbook = await createPurchaseReportWorkbook();
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", 'attachment; filename="grossiste-purchase-report.xlsx"');
    res.send(workbook);
  }),
);

reportsRouter.get(
  "/payments/export/excel",
  requireAuth,
  requirePermission("accounting.view"),
  asyncHandler(async (_req, res) => {
    const workbook = await createPaymentReportWorkbook();
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", 'attachment; filename="grossiste-payment-report.xlsx"');
    res.send(workbook);
  }),
);

reportsRouter.get(
  "/monthly-summary",
  requireAuth,
  requirePermission("accounting.view"),
  asyncHandler(async (req, res) => {
    const yearParam = req.query.year ? Number(req.query.year) : undefined;
    res.json(await getMonthlyRevenuePurchaseSummary(yearParam));
  }),
);

reportsRouter.get(
  "/aging-summary",
  requireAuth,
  requirePermission("accounting.view"),
  asyncHandler(async (_req, res) => {
    res.json(await getDetailedAgingSummary());
  }),
);

reportsRouter.get(
  "/stock-valuation",
  requireAuth,
  requirePermission("inventory.view"),
  asyncHandler(async (_req, res) => {
    res.json(await getStockValuationSummary());
  }),
);
