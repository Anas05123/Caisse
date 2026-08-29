import { describe, expect, it, vi } from "vitest";
import {
  getMonthlyRevenuePurchaseSummary,
  getDetailedAgingSummary,
  getStockValuationSummary,
} from "../reports.service.js";
import { prisma } from "../../../lib/prisma.js";
import { Prisma } from "@prisma/client";

describe("reports.service - Additive Reporting Dashboards", () => {
  it("should calculate monthly revenue, purchases, cash flow, and margin summary", async () => {
    vi.spyOn(prisma.salesInvoice, "findMany").mockResolvedValue([
      {
        id: "si-1",
        issueDate: new Date("2026-08-15T10:00:00Z"),
        subtotal: new Prisma.Decimal(1000),
        totalAmount: new Prisma.Decimal(1190),
        status: "POSTED",
      } as any,
    ]);

    vi.spyOn(prisma.purchaseInvoice, "findMany").mockResolvedValue([
      {
        id: "pi-1",
        issueDate: new Date("2026-08-10T10:00:00Z"),
        subtotal: new Prisma.Decimal(600),
        totalAmount: new Prisma.Decimal(714),
        status: "POSTED",
      } as any,
    ]);

    vi.spyOn(prisma.payment, "findMany").mockResolvedValue([
      {
        id: "pay-1",
        paymentDate: new Date("2026-08-16T10:00:00Z"),
        direction: "INBOUND",
        amount: new Prisma.Decimal(1190),
      } as any,
      {
        id: "pay-2",
        paymentDate: new Date("2026-08-12T10:00:00Z"),
        direction: "OUTBOUND",
        amount: new Prisma.Decimal(714),
      } as any,
    ]);

    const summary = await getMonthlyRevenuePurchaseSummary(2026);

    expect(summary.year).toBe(2026);
    expect(summary.months).toHaveLength(12);

    const august = summary.months[7]; // August is index 7
    expect(august.monthKey).toBe("2026-08");
    expect(august.invoicedSalesHT).toBe(1000);
    expect(august.invoicedSalesTTC).toBe(1190);
    expect(august.collectedAmount).toBe(1190);
    expect(august.invoicedPurchasesHT).toBe(600);
    expect(august.disbursedAmount).toBe(714);
    expect(august.netMarginHT).toBe(400); // 1000 - 600

    expect(summary.yearTotals.totalInvoicedSalesHT).toBe(1000);
    expect(summary.yearTotals.totalNetMarginHT).toBe(400);
  });

  it("should calculate detailed aging buckets for receivables and payables", async () => {
    vi.spyOn(prisma.client, "findMany").mockResolvedValue([
      {
        id: "cli-1",
        code: "CLI-001",
        companyName: "Librairie Sousse",
        currentBalance: new Prisma.Decimal(500),
        city: "Sousse",
        phone: "73000000",
      } as any,
    ]);

    vi.spyOn(prisma.supplier, "findMany").mockResolvedValue([
      {
        id: "sup-1",
        code: "SUP-001",
        companyName: "Papeterie Tunisienne",
        currentBalance: new Prisma.Decimal(300),
        city: "Tunis",
        phone: "71000000",
      } as any,
    ]);

    vi.spyOn(prisma.salesInvoice, "findMany").mockResolvedValue([
      {
        id: "si-1",
        invoiceNumber: "FV-2026-0001",
        issueDate: new Date(),
        dueDate: new Date(Date.now() - 15 * 86400000), // 15 days overdue
        clientId: "cli-1",
        client: { id: "cli-1", companyName: "Librairie Sousse", code: "CLI-001" },
        warehouseId: "wh-1",
        warehouse: { id: "wh-1", name: "Dépôt" },
        status: "POSTED",
        paymentStatus: "PARTIAL",
        deliveryStatus: "DELIVERED",
        subtotalAmount: new Prisma.Decimal(400),
        taxAmount: new Prisma.Decimal(76),
        totalAmount: new Prisma.Decimal(476),
        paidAmount: new Prisma.Decimal(0),
        balanceDue: new Prisma.Decimal(476),
        notes: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        items: [],
      } as any,
    ]);

    vi.spyOn(prisma.purchaseInvoice, "findMany").mockResolvedValue([
      {
        id: "pi-1",
        invoiceNumber: "FA-2026-0001",
        supplierInvoiceNumber: "FACT-SUP-99",
        issueDate: new Date(),
        dueDate: new Date(Date.now() - 45 * 86400000), // 45 days overdue
        supplierId: "sup-1",
        supplier: { id: "sup-1", companyName: "Papeterie Tunisienne", code: "SUP-001" },
        warehouseId: "wh-1",
        warehouse: { id: "wh-1", name: "Dépôt" },
        status: "POSTED",
        paymentStatus: "UNPAID",
        subtotalAmount: new Prisma.Decimal(250),
        taxAmount: new Prisma.Decimal(47.5),
        totalAmount: new Prisma.Decimal(297.5),
        paidAmount: new Prisma.Decimal(0),
        balanceDue: new Prisma.Decimal(297.5),
        notes: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        items: [],
      } as any,
    ]);

    const aging = await getDetailedAgingSummary();

    expect(aging.asOfDate).toBeDefined();
    expect(aging.receivables.topDebtors).toHaveLength(1);
    expect(aging.receivables.topDebtors[0].name).toBe("Librairie Sousse");
    expect(aging.payables.topCreditors).toHaveLength(1);
    expect(aging.payables.topCreditors[0].name).toBe("Papeterie Tunisienne");
  });

  it("should calculate total stock valuation at cost and wholesale price with margins", async () => {
    vi.spyOn(prisma.product, "count")
      .mockResolvedValueOnce(2) // total
      .mockResolvedValueOnce(2); // active

    vi.spyOn(prisma.product, "findMany").mockResolvedValue([
      {
        id: "prod-1",
        code: "STYLO",
        name: "Stylo Bleu",
        purchasePrice: new Prisma.Decimal(0.5),
        wholesalePrice: new Prisma.Decimal(0.8),
        categoryId: "cat-1",
        category: { id: "cat-1", name: "Écriture" },
        stockLevels: [
          {
            warehouseId: "wh-1",
            warehouse: { id: "wh-1", name: "Dépôt Principal" },
            quantity: new Prisma.Decimal(100),
          },
        ],
      } as any,
    ]);

    vi.spyOn(prisma.warehouse, "findMany").mockResolvedValue([
      { id: "wh-1", name: "Dépôt Principal", isActive: true } as any,
    ]);

    const valuation = await getStockValuationSummary();

    expect(valuation.totalProducts).toBe(2);
    expect(valuation.totalQuantityOnHand).toBe(100);
    expect(valuation.totalCostValuationHT).toBe(50); // 100 * 0.5
    expect(valuation.totalWholesaleValuationHT).toBe(80); // 100 * 0.8
    expect(valuation.potentialGrossMarginHT).toBe(30); // 80 - 50
    expect(valuation.potentialMarginRatePercent).toBe(37.5); // 30 / 80 * 100
    expect(valuation.categories).toHaveLength(1);
    expect(valuation.categories[0].categoryName).toBe("Écriture");
    expect(valuation.warehouses).toHaveLength(1);
    expect(valuation.warehouses[0].warehouseName).toBe("Dépôt Principal");
  });
});