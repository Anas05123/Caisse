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
  });

  const filtered = invoices.filter((invoice) => {
    const issueTime = new Date(invoice.issueDate).getTime();
    return (!filters.dateFrom || issueTime >= filters.dateFrom.getTime()) && (!filters.dateTo || issueTime <= filters.dateTo.getTime());
  });

  return {
    totals: {
      count: filtered.length,
      totalAmount: filtered.reduce((sum, item) => sum + item.totalAmount, 0),
      paidAmount: filtered.reduce((sum, item) => sum + item.paidAmount, 0),
      balanceAmount: filtered.reduce((sum, item) => sum + item.balanceDue, 0),
    },
    invoices: filtered,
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
  });

  const filtered = invoices.filter((invoice) => {
    const issueTime = new Date(invoice.issueDate).getTime();
    return (!filters.dateFrom || issueTime >= filters.dateFrom.getTime()) && (!filters.dateTo || issueTime <= filters.dateTo.getTime());
  });

  return {
    totals: {
      count: filtered.length,
      totalAmount: filtered.reduce((sum, item) => sum + item.totalAmount, 0),
      paidAmount: filtered.reduce((sum, item) => sum + item.paidAmount, 0),
      balanceAmount: filtered.reduce((sum, item) => sum + item.balanceDue, 0),
    },
    invoices: filtered,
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
  });

  const filtered = payments.filter((payment) => {
    const paymentTime = new Date(payment.paymentDate).getTime();
    return (!filters.dateFrom || paymentTime >= filters.dateFrom.getTime()) && (!filters.dateTo || paymentTime <= filters.dateTo.getTime());
  });

  return {
    count: filtered.length,
    inboundAmount: filtered.filter((item) => item.direction === "INBOUND").reduce((sum, item) => sum + item.amount, 0),
    outboundAmount: filtered.filter((item) => item.direction === "OUTBOUND").reduce((sum, item) => sum + item.amount, 0),
    payments: filtered,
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
