import { prisma } from "../../lib/prisma.js";
import { decimalToNumber, toMoney } from "../../lib/serialize.js";
import { listClients } from "../partners/partners.service.js";
import { listProducts, listStockLevels, listStockMovements } from "../inventory/inventory.service.js";

export async function getDashboardSummary() {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [clientCount, supplierCount, productCount, stockLevels, recentMovements, clients, products, salesInvoices, purchaseInvoices] =
    await Promise.all([
      prisma.client.count({ where: { isActive: true } }),
      prisma.supplier.count({ where: { isActive: true } }),
      prisma.product.count({ where: { isActive: true } }),
      prisma.stockLevel.findMany({
        include: {
          product: true,
          warehouse: true,
        },
      }),
      listStockMovements({}),
      listClients(),
      listProducts(),
      prisma.salesInvoice.findMany({
        where: { status: "POSTED" },
        select: { issueDate: true, totalAmount: true, paidAmount: true, dueDate: true, paymentStatus: true },
      }),
      prisma.purchaseInvoice.findMany({
        where: { status: "POSTED" },
        select: { totalAmount: true, paidAmount: true, dueDate: true, paymentStatus: true },
      }),
    ]);

  const stockValue = stockLevels.reduce(
    (sum, level) => sum + decimalToNumber(level.quantity) * decimalToNumber(level.product.purchasePrice),
    0,
  );
  const salesToday = salesInvoices
    .filter((invoice) => invoice.issueDate >= startOfToday)
    .reduce((sum, invoice) => sum + decimalToNumber(invoice.totalAmount), 0);
  const receivables = salesInvoices.reduce(
    (sum, invoice) => sum + (decimalToNumber(invoice.totalAmount) - decimalToNumber(invoice.paidAmount)),
    0,
  );
  const payables = purchaseInvoices.reduce(
    (sum, invoice) => sum + (decimalToNumber(invoice.totalAmount) - decimalToNumber(invoice.paidAmount)),
    0,
  );
  const overdueReceivables = salesInvoices.filter(
    (invoice) => invoice.paymentStatus !== "PAID" && invoice.dueDate && invoice.dueDate < new Date(),
  ).length;

  const lowStock = await listStockLevels({ lowStock: true });

  return {
    metrics: [
      {
        key: "salesToday",
        label: "Today's Sales",
        value: toMoney(salesToday),
        detail: `${clientCount} active clients ready for invoicing`,
        trend: "up" as const,
      },
      {
        key: "receivables",
        label: "Receivables",
        value: toMoney(receivables),
        detail: `${overdueReceivables} overdue sales invoices`,
        trend: overdueReceivables > 0 ? ("down" as const) : ("up" as const),
      },
      {
        key: "payables",
        label: "Supplier Payables",
        value: toMoney(payables),
        detail: `${supplierCount} configured suppliers`,
        trend: "stable" as const,
      },
      {
        key: "stockValue",
        label: "Stock Value",
        value: toMoney(stockValue),
        detail: `${productCount} catalog items, ${lowStock.length} at reorder point`,
        trend: lowStock.length > 0 ? ("down" as const) : ("up" as const),
      },
    ],
    lowStock,
    recentMovements,
    topClients: [...clients].sort((left, right) => right.currentBalance - left.currentBalance).slice(0, 5),
    topProducts: [...products].sort((left, right) => right.totalStock - left.totalStock).slice(0, 5),
  };
}
