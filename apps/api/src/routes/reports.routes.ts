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
import { getAccountingReport, getBalanceReport, getPaymentReport, getPurchaseReport, getSalesReport } from "../modules/reports/reports.service.js";
import { reportQuerySchema } from "../modules/reports/reports.schemas.js";

export const reportsRouter = Router();

reportsRouter.get(
  "/overview",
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
  asyncHandler(async (_req, res) => {
    const pdf = await createOverviewPdf();
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", 'attachment; filename="grossiste-overview-report.pdf"');
    res.send(pdf);
  }),
);

reportsRouter.get(
  "/overview/export/excel",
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
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, reportQuerySchema);
    response.json(await getSalesReport(query));
  }),
);

reportsRouter.get(
  "/purchases",
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, reportQuerySchema);
    response.json(await getPurchaseReport(query));
  }),
);

reportsRouter.get(
  "/payments",
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, reportQuerySchema);
    response.json(await getPaymentReport(query));
  }),
);

reportsRouter.get(
  "/accounting",
  asyncHandler(async (_request, response) => {
    response.json(await getAccountingReport());
  }),
);

reportsRouter.get(
  "/balances",
  asyncHandler(async (_request, response) => {
    response.json(await getBalanceReport());
  }),
);

reportsRouter.get(
  "/sales/export/excel",
  asyncHandler(async (_req, res) => {
    const workbook = await createSalesReportWorkbook();
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", 'attachment; filename="grossiste-sales-report.xlsx"');
    res.send(workbook);
  }),
);

reportsRouter.get(
  "/purchases/export/excel",
  asyncHandler(async (_req, res) => {
    const workbook = await createPurchaseReportWorkbook();
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", 'attachment; filename="grossiste-purchase-report.xlsx"');
    res.send(workbook);
  }),
);

reportsRouter.get(
  "/payments/export/excel",
  asyncHandler(async (_req, res) => {
    const workbook = await createPaymentReportWorkbook();
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", 'attachment; filename="grossiste-payment-report.xlsx"');
    res.send(workbook);
  }),
);
