import { prisma } from "../../lib/prisma.js";
import { decimalToNumber } from "../../lib/serialize.js";
import { listPayments, listPurchaseInvoices, listSalesInvoices } from "../commerce/commerce.service.js";

export async function getSalesReport(filters: {
  search?: string;
  dateFrom?: Date;
  dateTo?: Date;
  clientId?: string;
  warehouseId?: string;
}) {
  const invoices = await listSalesInvoices({
    search: filters.search,
    clientId: filters.clientId,
    warehouseId: filters.warehouseId,
    dateFrom: filters.dateFrom,
    dateTo: filters.dateTo,
  });

  return {
    totals: {
      count: invoices.length,
      totalAmount: Math.round(invoices.reduce((sum, item) => sum + item.totalAmount, 0) * 100) / 100,
      paidAmount: Math.round(invoices.reduce((sum, item) => sum + item.paidAmount, 0) * 100) / 100,
      balanceAmount: Math.round(invoices.reduce((sum, item) => sum + item.balanceDue, 0) * 100) / 100,
    },
    invoices,
  };
}

export async function getPurchaseReport(filters: {
  search?: string;
  dateFrom?: Date;
  dateTo?: Date;
  supplierId?: string;
  warehouseId?: string;
}) {
  const invoices = await listPurchaseInvoices({
    search: filters.search,
    supplierId: filters.supplierId,
    warehouseId: filters.warehouseId,
    dateFrom: filters.dateFrom,
    dateTo: filters.dateTo,
  });

  return {
    totals: {
      count: invoices.length,
      totalAmount: Math.round(invoices.reduce((sum, item) => sum + item.totalAmount, 0) * 100) / 100,
      paidAmount: Math.round(invoices.reduce((sum, item) => sum + item.paidAmount, 0) * 100) / 100,
      balanceAmount: Math.round(invoices.reduce((sum, item) => sum + item.balanceDue, 0) * 100) / 100,
    },
    invoices,
  };
}

export async function getPaymentReport(filters: {
  search?: string;
  dateFrom?: Date;
  dateTo?: Date;
  clientId?: string;
  supplierId?: string;
}) {
  const payments = await listPayments({
    search: filters.search,
    clientId: filters.clientId,
    supplierId: filters.supplierId,
    dateFrom: filters.dateFrom,
    dateTo: filters.dateTo,
  });

  return {
    count: payments.length,
    inboundAmount: Math.round(payments.filter((item) => item.direction === "INBOUND").reduce((sum, item) => sum + item.amount, 0) * 100) / 100,
    outboundAmount: Math.round(payments.filter((item) => item.direction === "OUTBOUND").reduce((sum, item) => sum + item.amount, 0) * 100) / 100,
    payments,
  };
}

export async function getBalanceReport() {
  const now = new Date();
  const [clients, suppliers, overdueReceivables, overduePayables] = await Promise.all([
    prisma.client.findMany({
      where: {
        currentBalance: {
          gt: 0,
        },
      },
      orderBy: {
        currentBalance: "desc",
      },
      take: 10,
    }),
    prisma.supplier.findMany({
      where: {
        currentBalance: {
          gt: 0,
        },
      },
      orderBy: {
        currentBalance: "desc",
      },
      take: 10,
    }),
    prisma.salesInvoice.count({
      where: {
        paymentStatus: {
          not: "PAID",
        },
        dueDate: {
          lt: now,
        },
      },
    }),
    prisma.purchaseInvoice.count({
      where: {
        paymentStatus: {
          not: "PAID",
        },
        dueDate: {
          lt: now,
        },
      },
    }),
  ]);

  return {
    receivablesTotal: clients.reduce((sum, client) => sum + decimalToNumber(client.currentBalance), 0),
    payablesTotal: suppliers.reduce((sum, supplier) => sum + decimalToNumber(supplier.currentBalance), 0),
    overdueReceivables,
    overduePayables,
    clients: clients.map((client) => ({
      id: client.id,
      code: client.code,
      name: client.companyName,
      balance: decimalToNumber(client.currentBalance),
      city: client.city,
      paymentTerms: client.paymentTerms,
    })),
    suppliers: suppliers.map((supplier) => ({
      id: supplier.id,
      code: supplier.code,
      name: supplier.companyName,
      balance: decimalToNumber(supplier.currentBalance),
      city: supplier.city,
      paymentTerms: supplier.paymentTerms,
    })),
  };
}

function allocateAgingBucket(dueDate: string | null, balance: number, now: Date) {
  if (!dueDate || balance <= 0) {
    return { current: balance, days30: 0, days60: 0, days90: 0 };
  }

  const diffInDays = Math.floor((now.getTime() - new Date(dueDate).getTime()) / (1000 * 60 * 60 * 24));

  if (diffInDays <= 0) {
    return { current: balance, days30: 0, days60: 0, days90: 0 };
  }

  if (diffInDays <= 30) {
    return { current: 0, days30: balance, days60: 0, days90: 0 };
  }

  if (diffInDays <= 60) {
    return { current: 0, days30: 0, days60: balance, days90: 0 };
  }

  return { current: 0, days30: 0, days60: 0, days90: balance };
}

export async function getAccountingReport() {
  const now = new Date();
  const [salesInvoices, purchaseInvoices, fiscalSettings] = await Promise.all([
    listSalesInvoices({ status: "POSTED" }),
    listPurchaseInvoices({ status: "POSTED" }),
    prisma.fiscalSettings.upsert({
      where: { id: "default" },
      update: {},
      create: { id: "default" },
    }),
  ]);

  const receivablesAging = salesInvoices.reduce(
    (totals, invoice) => {
      const bucket = allocateAgingBucket(invoice.dueDate, invoice.balanceDue, now);
      return {
        current: totals.current + bucket.current,
        days30: totals.days30 + bucket.days30,
        days60: totals.days60 + bucket.days60,
        days90: totals.days90 + bucket.days90,
      };
    },
    { current: 0, days30: 0, days60: 0, days90: 0 },
  );

  const payablesAging = purchaseInvoices.reduce(
    (totals, invoice) => {
      const bucket = allocateAgingBucket(invoice.dueDate, invoice.balanceDue, now);
      return {
        current: totals.current + bucket.current,
        days30: totals.days30 + bucket.days30,
        days60: totals.days60 + bucket.days60,
        days90: totals.days90 + bucket.days90,
      };
    },
    { current: 0, days30: 0, days60: 0, days90: 0 },
  );

  const salesTaxDue = salesInvoices.reduce((sum, invoice) => sum + invoice.taxAmount, 0);
  const purchaseTaxCredit = purchaseInvoices.reduce((sum, invoice) => sum + invoice.taxAmount, 0);

  return {
    currencyCode: fiscalSettings.currencyCode,
    localeCode: fiscalSettings.localeCode,
    vatRates: {
      defaultRate: decimalToNumber(fiscalSettings.defaultVatRate),
      reducedRate: decimalToNumber(fiscalSettings.reducedVatRate),
      superReducedRate: decimalToNumber(fiscalSettings.superReducedVatRate),
      fodecEnabled: fiscalSettings.fodecEnabled,
      fodecRate: decimalToNumber(fiscalSettings.fodecRate),
      stampDutyEnabled: fiscalSettings.stampDutyEnabled,
      stampDutyAmount: decimalToNumber(fiscalSettings.stampDutyAmount),
    },
    receivablesAging,
    payablesAging,
    salesTaxDue,
    purchaseTaxCredit,
    netVatDue: salesTaxDue - purchaseTaxCredit,
    overdueSalesInvoices: salesInvoices.filter((invoice) => invoice.balanceDue > 0 && invoice.dueDate && new Date(invoice.dueDate) < now).slice(0, 10),
    overduePurchaseInvoices: purchaseInvoices.filter((invoice) => invoice.balanceDue > 0 && invoice.dueDate && new Date(invoice.dueDate) < now).slice(0, 10),
  };
}

const MONTH_NAMES_FR = [
  "Janvier",
  "Février",
  "Mars",
  "Avril",
  "Mai",
  "Juin",
  "Juillet",
  "Août",
  "Septembre",
  "Octobre",
  "Novembre",
  "Décembre",
];

export async function getMonthlyRevenuePurchaseSummary(year?: number) {
  const targetYear = year || new Date().getFullYear();
  const startDate = new Date(targetYear, 0, 1);
  const endDate = new Date(targetYear, 11, 31, 23, 59, 59, 999);

  const [salesInvoices, purchaseInvoices, payments] = await Promise.all([
    prisma.salesInvoice.findMany({
      where: {
        issueDate: { gte: startDate, lte: endDate },
        status: "POSTED",
      },
      select: {
        issueDate: true,
        subtotal: true,
        totalAmount: true,
      },
    }),
    prisma.purchaseInvoice.findMany({
      where: {
        issueDate: { gte: startDate, lte: endDate },
        status: "POSTED",
      },
      select: {
        issueDate: true,
        subtotal: true,
        totalAmount: true,
      },
    }),
    prisma.payment.findMany({
      where: {
        paymentDate: { gte: startDate, lte: endDate },
      },
      select: {
        paymentDate: true,
        direction: true,
        amount: true,
      },
    }),
  ]);

  const months = Array.from({ length: 12 }, (_, monthIdx) => {
    const monthStr = String(monthIdx + 1).padStart(2, "0");
    const monthKey = `${targetYear}-${monthStr}`;
    const monthLabel = `${MONTH_NAMES_FR[monthIdx]} ${targetYear}`;

    let invoicedSalesHT = 0;
    let invoicedSalesTTC = 0;
    let salesInvoiceCount = 0;

    for (const inv of salesInvoices) {
      if (inv.issueDate.getMonth() === monthIdx) {
        invoicedSalesHT += decimalToNumber(inv.subtotal);
        invoicedSalesTTC += decimalToNumber(inv.totalAmount);
        salesInvoiceCount += 1;
      }
    }

    let invoicedPurchasesHT = 0;
    let invoicedPurchasesTTC = 0;
    let purchaseInvoiceCount = 0;

    for (const pinv of purchaseInvoices) {
      if (pinv.issueDate.getMonth() === monthIdx) {
        invoicedPurchasesHT += decimalToNumber(pinv.subtotal);
        invoicedPurchasesTTC += decimalToNumber(pinv.totalAmount);
        purchaseInvoiceCount += 1;
      }
    }

    let collectedAmount = 0;
    let disbursedAmount = 0;

    for (const pay of payments) {
      if (pay.paymentDate.getMonth() === monthIdx) {
        const amt = decimalToNumber(pay.amount);
        if (pay.direction === "INBOUND") {
          collectedAmount += amt;
        } else {
          disbursedAmount += amt;
        }
      }
    }

    return {
      monthKey,
      monthLabel,
      invoicedSalesHT: Math.round(invoicedSalesHT * 1000) / 1000,
      invoicedSalesTTC: Math.round(invoicedSalesTTC * 1000) / 1000,
      salesInvoiceCount,
      collectedAmount: Math.round(collectedAmount * 1000) / 1000,
      invoicedPurchasesHT: Math.round(invoicedPurchasesHT * 1000) / 1000,
      invoicedPurchasesTTC: Math.round(invoicedPurchasesTTC * 1000) / 1000,
      purchaseInvoiceCount,
      disbursedAmount: Math.round(disbursedAmount * 1000) / 1000,
      netMarginHT: Math.round((invoicedSalesHT - invoicedPurchasesHT) * 1000) / 1000,
    };
  });

  const yearTotals = months.reduce(
    (acc, m) => ({
      totalInvoicedSalesHT: Math.round((acc.totalInvoicedSalesHT + m.invoicedSalesHT) * 1000) / 1000,
      totalInvoicedSalesTTC: Math.round((acc.totalInvoicedSalesTTC + m.invoicedSalesTTC) * 1000) / 1000,
      totalCollected: Math.round((acc.totalCollected + m.collectedAmount) * 1000) / 1000,
      totalInvoicedPurchasesHT: Math.round((acc.totalInvoicedPurchasesHT + m.invoicedPurchasesHT) * 1000) / 1000,
      totalInvoicedPurchasesTTC: Math.round((acc.totalInvoicedPurchasesTTC + m.invoicedPurchasesTTC) * 1000) / 1000,
      totalDisbursed: Math.round((acc.totalDisbursed + m.disbursedAmount) * 1000) / 1000,
      totalNetMarginHT: Math.round((acc.totalNetMarginHT + m.netMarginHT) * 1000) / 1000,
    }),
    {
      totalInvoicedSalesHT: 0,
      totalInvoicedSalesTTC: 0,
      totalCollected: 0,
      totalInvoicedPurchasesHT: 0,
      totalInvoicedPurchasesTTC: 0,
      totalDisbursed: 0,
      totalNetMarginHT: 0,
    },
  );

  return {
    year: targetYear,
    months,
    yearTotals,
  };
}

export async function getDetailedAgingSummary() {
  const now = new Date();

  const [clients, suppliers, salesInvoices, purchaseInvoices] = await Promise.all([
    prisma.client.findMany({
      where: { currentBalance: { gt: 0 } },
      select: {
        id: true,
        code: true,
        companyName: true,
        currentBalance: true,
        city: true,
        phone: true,
      },
      orderBy: { currentBalance: "desc" },
      take: 10,
    }),
    prisma.supplier.findMany({
      where: { currentBalance: { gt: 0 } },
      select: {
        id: true,
        code: true,
        companyName: true,
        currentBalance: true,
        city: true,
        phone: true,
      },
      orderBy: { currentBalance: "desc" },
      take: 10,
    }),
    listSalesInvoices({ status: "POSTED" }),
    listPurchaseInvoices({ status: "POSTED" }),
  ]);

  const receivablesBuckets = salesInvoices.reduce(
    (totals, inv) => {
      const b = allocateAgingBucket(inv.dueDate, inv.balanceDue, now);
      return {
        current: Math.round((totals.current + b.current) * 1000) / 1000,
        days30: Math.round((totals.days30 + b.days30) * 1000) / 1000,
        days60: Math.round((totals.days60 + b.days60) * 1000) / 1000,
        days90: Math.round((totals.days90 + b.days90) * 1000) / 1000,
      };
    },
    { current: 0, days30: 0, days60: 0, days90: 0 },
  );

  const payablesBuckets = purchaseInvoices.reduce(
    (totals, pinv) => {
      const b = allocateAgingBucket(pinv.dueDate, pinv.balanceDue, now);
      return {
        current: Math.round((totals.current + b.current) * 1000) / 1000,
        days30: Math.round((totals.days30 + b.days30) * 1000) / 1000,
        days60: Math.round((totals.days60 + b.days60) * 1000) / 1000,
        days90: Math.round((totals.days90 + b.days90) * 1000) / 1000,
      };
    },
    { current: 0, days30: 0, days60: 0, days90: 0 },
  );

  const topDebtors = clients.map((c) => {
    const clientInvoices = salesInvoices.filter((i) => i.clientId === c.id);
    const clientBuckets = clientInvoices.reduce(
      (totals, inv) => {
        const b = allocateAgingBucket(inv.dueDate, inv.balanceDue, now);
        return {
          current: totals.current + b.current,
          days30: totals.days30 + b.days30,
          days60: totals.days60 + b.days60,
          days90: totals.days90 + b.days90,
        };
      },
      { current: 0, days30: 0, days60: 0, days90: 0 },
    );

    return {
      id: c.id,
      code: c.code,
      name: c.companyName,
      totalBalance: decimalToNumber(c.currentBalance),
      current: Math.round(clientBuckets.current * 1000) / 1000,
      days30: Math.round(clientBuckets.days30 * 1000) / 1000,
      days60: Math.round(clientBuckets.days60 * 1000) / 1000,
      days90: Math.round(clientBuckets.days90 * 1000) / 1000,
      city: c.city,
      phone: c.phone,
    };
  });

  const topCreditors = suppliers.map((s) => {
    const suppInvoices = purchaseInvoices.filter((i) => i.supplierId === s.id);
    const suppBuckets = suppInvoices.reduce(
      (totals, pinv) => {
        const b = allocateAgingBucket(pinv.dueDate, pinv.balanceDue, now);
        return {
          current: totals.current + b.current,
          days30: totals.days30 + b.days30,
          days60: totals.days60 + b.days60,
          days90: totals.days90 + b.days90,
        };
      },
      { current: 0, days30: 0, days60: 0, days90: 0 },
    );

    return {
      id: s.id,
      code: s.code,
      name: s.companyName,
      totalBalance: decimalToNumber(s.currentBalance),
      current: Math.round(suppBuckets.current * 1000) / 1000,
      days30: Math.round(suppBuckets.days30 * 1000) / 1000,
      days60: Math.round(suppBuckets.days60 * 1000) / 1000,
      days90: Math.round(suppBuckets.days90 * 1000) / 1000,
      city: s.city,
      phone: s.phone,
    };
  });

  return {
    asOfDate: now.toISOString(),
    receivables: {
      total: Math.round((receivablesBuckets.current + receivablesBuckets.days30 + receivablesBuckets.days60 + receivablesBuckets.days90) * 1000) / 1000,
      buckets: receivablesBuckets,
      topDebtors,
    },
    payables: {
      total: Math.round((payablesBuckets.current + payablesBuckets.days30 + payablesBuckets.days60 + payablesBuckets.days90) * 1000) / 1000,
      buckets: payablesBuckets,
      topCreditors,
    },
  };
}

export async function getStockValuationSummary() {
  const [totalProducts, activeProducts, products, warehouses] = await Promise.all([
    prisma.product.count(),
    prisma.product.count({ where: { isActive: true } }),
    prisma.product.findMany({
      where: { isActive: true },
      include: {
        category: true,
        stockLevels: {
          include: {
            warehouse: true,
          },
        },
      },
    }),
    prisma.warehouse.findMany({
      where: { isActive: true },
    }),
  ]);

  let totalQuantityOnHand = 0;
  let totalCostValuationHT = 0;
  let totalWholesaleValuationHT = 0;

  const categoryMap = new Map<string, {
    categoryName: string;
    productCount: number;
    totalQuantity: number;
    costValuation: number;
    saleValuation: number;
  }>();

  const warehouseMap = new Map<string, {
    warehouseName: string;
    totalQuantity: number;
    costValuation: number;
  }>();

  for (const w of warehouses) {
    warehouseMap.set(w.id, {
      warehouseName: w.name,
      totalQuantity: 0,
      costValuation: 0,
    });
  }

  for (const product of products) {
    const purchasePrice = decimalToNumber(product.purchasePrice);
    const wholesalePrice = decimalToNumber(product.wholesalePrice);

    let productTotalQty = 0;

    for (const sl of product.stockLevels) {
      const qty = decimalToNumber(sl.quantity);
      if (qty > 0) {
        productTotalQty += qty;
        totalQuantityOnHand += qty;
        totalCostValuationHT += qty * purchasePrice;
        totalWholesaleValuationHT += qty * wholesalePrice;

        const wEntry = warehouseMap.get(sl.warehouseId) || {
          warehouseName: sl.warehouse?.name || "Entrepôt",
          totalQuantity: 0,
          costValuation: 0,
        };
        wEntry.totalQuantity += qty;
        wEntry.costValuation += qty * purchasePrice;
        warehouseMap.set(sl.warehouseId, wEntry);
      }
    }

    const catId = product.categoryId;
    const catEntry = categoryMap.get(catId) || {
      categoryName: product.category?.name || "Général",
      productCount: 0,
      totalQuantity: 0,
      costValuation: 0,
      saleValuation: 0,
    };
    catEntry.productCount += 1;
    catEntry.totalQuantity += productTotalQty;
    catEntry.costValuation += productTotalQty * purchasePrice;
    catEntry.saleValuation += productTotalQty * wholesalePrice;
    categoryMap.set(catId, catEntry);
  }

  const potentialGrossMarginHT = totalWholesaleValuationHT - totalCostValuationHT;
  const potentialMarginRatePercent =
    totalWholesaleValuationHT > 0
      ? Math.round((potentialGrossMarginHT / totalWholesaleValuationHT) * 10000) / 100
      : 0;

  const categories = Array.from(categoryMap.entries()).map(([categoryId, val]) => ({
    categoryId,
    categoryName: val.categoryName,
    productCount: val.productCount,
    totalQuantity: Math.round(val.totalQuantity * 1000) / 1000,
    costValuation: Math.round(val.costValuation * 1000) / 1000,
    saleValuation: Math.round(val.saleValuation * 1000) / 1000,
  }));

  const warehouseValuations = Array.from(warehouseMap.entries()).map(([warehouseId, val]) => ({
    warehouseId,
    warehouseName: val.warehouseName,
    totalQuantity: Math.round(val.totalQuantity * 1000) / 1000,
    costValuation: Math.round(val.costValuation * 1000) / 1000,
  }));

  return {
    totalProducts,
    activeProducts,
    totalQuantityOnHand: Math.round(totalQuantityOnHand * 1000) / 1000,
    totalCostValuationHT: Math.round(totalCostValuationHT * 1000) / 1000,
    totalWholesaleValuationHT: Math.round(totalWholesaleValuationHT * 1000) / 1000,
    potentialGrossMarginHT: Math.round(potentialGrossMarginHT * 1000) / 1000,
    potentialMarginRatePercent,
    categories,
    warehouses: warehouseValuations,
  };
}
