import {
  DeliveryStatus,
  InvoicePaymentStatus,
  InvoiceStatus,
  PaymentDirection,
  Prisma,
  type Product,
} from "@prisma/client";

import { badRequest, notFound } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import { decimalToNumber, toIsoString } from "../../lib/serialize.js";
import { applyStockDeltaTransaction } from "../inventory/inventory.service.js";
import {
  adjustPartnerBalanceTransaction,
  recordPartnerLedgerEntryTransaction,
} from "../partners/partners.service.js";

function contains(search?: string) {
  return search ? { contains: search, mode: "insensitive" as const } : undefined;
}

function round2(value: number) {
  return Math.round(value * 100) / 100;
}

function round3(value: number) {
  return Math.round(value * 1000) / 1000;
}

async function buildCommerceDocumentNumberTransaction(
  transaction: Prisma.TransactionClient,
  prefix: "PI" | "SI" | "PAY",
  issueDate = new Date(),
) {
  const year = issueDate.getFullYear();
  const yearStart = new Date(year, 0, 1);
  const nextYearStart = new Date(year + 1, 0, 1);
  const fiscalSettings = transaction.fiscalSettings ? await transaction.fiscalSettings.findUnique({ where: { id: "default" } }) : null;

  if (typeof transaction.$executeRaw === "function") {
    await transaction.$executeRaw`
      SELECT pg_advisory_xact_lock(hashtext(${`commerce-document-number:${prefix}:${year}`}))
    `;
  }

  if (prefix === "SI") {
    const resolvedPrefix = fiscalSettings?.invoicePrefix ?? "FV";
    const count = typeof transaction.salesInvoice?.count === "function"
      ? await transaction.salesInvoice.count({
          where: {
            issueDate: {
              gte: yearStart,
              lt: nextYearStart,
            },
          },
        })
      : 0;
    return `${resolvedPrefix}${String(count + 1).padStart(5, "0")}/${year}`;
  }

  if (prefix === "PI") {
    const resolvedPrefix = fiscalSettings?.supplierInvoicePrefix ?? "FA";
    const count = typeof transaction.purchaseInvoice?.count === "function"
      ? await transaction.purchaseInvoice.count({
          where: {
            issueDate: {
              gte: yearStart,
              lt: nextYearStart,
            },
          },
        })
      : 0;
    return `${resolvedPrefix}${String(count + 1).padStart(5, "0")}/${year}`;
  }

  // Payment
  const count = typeof transaction.payment?.count === "function"
    ? await transaction.payment.count({
        where: {
          paymentDate: {
            gte: yearStart,
            lt: nextYearStart,
          },
        },
      })
    : 0;
  return `REG${String(count + 1).padStart(5, "0")}/${year}`;
}

async function lockSalesInvoiceRow(transaction: Prisma.TransactionClient, id: string) {
  await transaction.$queryRaw`
    SELECT "id"
    FROM "SalesInvoice"
    WHERE "id" = ${id}
    FOR UPDATE
  `;
}

async function lockPurchaseInvoiceRow(transaction: Prisma.TransactionClient, id: string) {
  await transaction.$queryRaw`
    SELECT "id"
    FROM "PurchaseInvoice"
    WHERE "id" = ${id}
    FOR UPDATE
  `;
}

async function lockClientRow(transaction: Prisma.TransactionClient, id: string) {
  await transaction.$queryRaw`
    SELECT "id"
    FROM "Client"
    WHERE "id" = ${id}
    FOR UPDATE
  `;
}

async function lockSupplierRow(transaction: Prisma.TransactionClient, id: string) {
  await transaction.$queryRaw`
    SELECT "id"
    FROM "Supplier"
    WHERE "id" = ${id}
    FOR UPDATE
  `;
}

function paymentStatusFromAmounts(totalAmount: number, paidAmount: number): InvoicePaymentStatus {
  if (paidAmount <= 0) {
    return "UNPAID";
  }

  if (paidAmount >= totalAmount) {
    return "PAID";
  }

  return "PARTIAL";
}

function mapInvoiceLine(item: {
  id: string;
  productId: string;
  product: Product;
  quantity: Prisma.Decimal;
  unitPrice: Prisma.Decimal;
  discountAmount: Prisma.Decimal;
  taxRate: Prisma.Decimal;
  lineSubtotal: Prisma.Decimal;
  lineTaxAmount: Prisma.Decimal;
  lineTotal: Prisma.Decimal;
}) {
  return {
    id: item.id,
    productId: item.productId,
    productCode: item.product.code,
    productName: item.product.name,
    quantity: decimalToNumber(item.quantity),
    unitPrice: decimalToNumber(item.unitPrice),
    discountAmount: decimalToNumber(item.discountAmount),
    taxRate: decimalToNumber(item.taxRate),
    lineSubtotal: decimalToNumber(item.lineSubtotal),
    lineTaxAmount: decimalToNumber(item.lineTaxAmount),
    lineTotal: decimalToNumber(item.lineTotal),
  };
}

function mapPurchaseInvoice(invoice: {
  id: string;
  invoiceNumber: string;
  supplierId: string;
  supplier: { companyName: string };
  warehouseId: string;
  warehouse: { name: string };
  issueDate: Date;
  dueDate: Date | null;
  status: InvoiceStatus;
  paymentStatus: InvoicePaymentStatus;
  subtotal: Prisma.Decimal;
  taxAmount: Prisma.Decimal;
  totalAmount: Prisma.Decimal;
  paidAmount: Prisma.Decimal;
  notes: string | null;
  createdAt: Date;
  items: Array<{
    id: string;
    productId: string;
    product: Product;
    quantity: Prisma.Decimal;
    unitPrice: Prisma.Decimal;
    discountAmount: Prisma.Decimal;
    taxRate: Prisma.Decimal;
    lineSubtotal: Prisma.Decimal;
    lineTaxAmount: Prisma.Decimal;
    lineTotal: Prisma.Decimal;
  }>;
}) {
  return {
    id: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    supplierId: invoice.supplierId,
    supplierName: invoice.supplier.companyName,
    warehouseId: invoice.warehouseId,
    warehouseName: invoice.warehouse.name,
    issueDate: invoice.issueDate.toISOString(),
    dueDate: toIsoString(invoice.dueDate),
    status: invoice.status,
    paymentStatus: invoice.paymentStatus,
    subtotal: decimalToNumber(invoice.subtotal),
    taxAmount: decimalToNumber(invoice.taxAmount),
    totalAmount: decimalToNumber(invoice.totalAmount),
    paidAmount: decimalToNumber(invoice.paidAmount),
    balanceDue: round2(decimalToNumber(invoice.totalAmount) - decimalToNumber(invoice.paidAmount)),
    notes: invoice.notes,
    createdAt: invoice.createdAt.toISOString(),
    items: invoice.items.map(mapInvoiceLine),
  };
}

function mapSalesInvoice(invoice: {
  id: string;
  invoiceNumber: string;
  clientId: string;
  client: { companyName: string };
  warehouseId: string;
  warehouse: { name: string };
  issueDate: Date;
  dueDate: Date | null;
  status: InvoiceStatus;
  paymentStatus: InvoicePaymentStatus;
  deliveryStatus: DeliveryStatus;
  subtotal: Prisma.Decimal;
  taxAmount: Prisma.Decimal;
  totalAmount: Prisma.Decimal;
  paidAmount: Prisma.Decimal;
  notes: string | null;
  createdAt: Date;
  items: Array<{
    id: string;
    productId: string;
    product: Product;
    quantity: Prisma.Decimal;
    unitPrice: Prisma.Decimal;
    discountAmount: Prisma.Decimal;
    taxRate: Prisma.Decimal;
    lineSubtotal: Prisma.Decimal;
    lineTaxAmount: Prisma.Decimal;
    lineTotal: Prisma.Decimal;
  }>;
}) {
  return {
    id: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    clientId: invoice.clientId,
    clientName: invoice.client.companyName,
    warehouseId: invoice.warehouseId,
    warehouseName: invoice.warehouse.name,
    issueDate: invoice.issueDate.toISOString(),
    dueDate: toIsoString(invoice.dueDate),
    status: invoice.status,
    paymentStatus: invoice.paymentStatus,
    deliveryStatus: invoice.deliveryStatus,
    subtotal: decimalToNumber(invoice.subtotal),
    taxAmount: decimalToNumber(invoice.taxAmount),
    totalAmount: decimalToNumber(invoice.totalAmount),
    paidAmount: decimalToNumber(invoice.paidAmount),
    balanceDue: round2(decimalToNumber(invoice.totalAmount) - decimalToNumber(invoice.paidAmount)),
    notes: invoice.notes,
    createdAt: invoice.createdAt.toISOString(),
    items: invoice.items.map(mapInvoiceLine),
  };
}

function mapPayment(payment: {
  id: string;
  paymentNumber: string;
  direction: PaymentDirection;
  paymentMethodId: string;
  paymentMethod: { name: string };
  clientId: string | null;
  client: { companyName: string } | null;
  supplierId: string | null;
  supplier: { companyName: string } | null;
  salesInvoiceId: string | null;
  salesInvoice: { invoiceNumber: string } | null;
  purchaseInvoiceId: string | null;
  purchaseInvoice: { invoiceNumber: string } | null;
  paymentDate: Date;
  amount: Prisma.Decimal;
  notes: string | null;
  createdAt: Date;
}) {
  return {
    id: payment.id,
    paymentNumber: payment.paymentNumber,
    direction: payment.direction,
    paymentMethodId: payment.paymentMethodId,
    paymentMethodName: payment.paymentMethod.name,
    clientId: payment.clientId,
    clientName: payment.client?.companyName ?? null,
    supplierId: payment.supplierId,
    supplierName: payment.supplier?.companyName ?? null,
    salesInvoiceId: payment.salesInvoiceId,
    salesInvoiceNumber: payment.salesInvoice?.invoiceNumber ?? null,
    purchaseInvoiceId: payment.purchaseInvoiceId,
    purchaseInvoiceNumber: payment.purchaseInvoice?.invoiceNumber ?? null,
    paymentDate: payment.paymentDate.toISOString(),
    amount: decimalToNumber(payment.amount),
    notes: payment.notes,
    createdAt: payment.createdAt.toISOString(),
  };
}

async function loadProductsMap(
  transaction: Prisma.TransactionClient,
  items: Array<{ productId: string }>,
) {
  const productIds = [...new Set(items.map((item) => item.productId))];
  const products = await transaction.product.findMany({
    where: { id: { in: productIds } },
  });

  if (products.length !== productIds.length) {
    throw badRequest("One or more selected products do not exist");
  }

  return new Map(products.map((product) => [product.id, product]));
}

function computeInvoiceLines(
  items: Array<{
    productId: string;
    quantity: number;
    unitPrice: number;
    discountAmount: number;
    taxRate: number;
  }>,
  products: Map<string, Product>,
) {
  return items.map((item) => {
    const product = products.get(item.productId);

    if (!product) {
      throw badRequest("One or more selected products do not exist");
    }

    const quantity = round3(item.quantity);
    const grossSubtotal = round2(quantity * item.unitPrice);
    const discountAmount = round2(item.discountAmount);
    const lineSubtotal = round2(grossSubtotal - discountAmount);

    if (lineSubtotal < 0) {
      throw badRequest(`Discount is too high for product ${product.name}`);
    }

    const lineTaxAmount = round2(lineSubtotal * (item.taxRate / 100));
    const lineTotal = round2(lineSubtotal + lineTaxAmount);

    return {
      product,
      productId: item.productId,
      quantity,
      unitPrice: round2(item.unitPrice),
      discountAmount,
      taxRate: round2(item.taxRate),
      lineSubtotal,
      lineTaxAmount,
      lineTotal,
    };
  });
}

export async function listPaymentMethods() {
  const methods = await prisma.paymentMethod.findMany({
    where: { isActive: true },
    orderBy: [{ type: "asc" }, { name: "asc" }],
  });

  return methods.map((method) => ({
    id: method.id,
    code: method.code,
    name: method.name,
    type: method.type,
    isActive: method.isActive,
  }));
}

export async function listPurchaseInvoices(filters: {
  search?: string;
  supplierId?: string;
  warehouseId?: string;
  status?: InvoiceStatus;
  paymentStatus?: InvoicePaymentStatus;
  dateFrom?: Date;
  dateTo?: Date;
}) {
  const dateTo = filters.dateTo ? new Date(filters.dateTo) : undefined;
  if (dateTo) {
    dateTo.setHours(23, 59, 59, 999);
  }

  const invoices = await prisma.purchaseInvoice.findMany({
    where: {
      supplierId: filters.supplierId,
      warehouseId: filters.warehouseId,
      status: filters.status,
      paymentStatus: filters.paymentStatus,
      issueDate: {
        gte: filters.dateFrom,
        lte: dateTo,
      },
      OR: filters.search
        ? [
            { invoiceNumber: contains(filters.search) },
            { supplier: { companyName: contains(filters.search) } },
            { warehouse: { name: contains(filters.search) } },
          ]
        : undefined,
    },
    include: {
      supplier: true,
      warehouse: true,
      items: {
        include: {
          product: true,
        },
      },
    },
    orderBy: [{ issueDate: "desc" }, { createdAt: "desc" }],
  });

  return invoices.map(mapPurchaseInvoice);
}

export async function listSalesInvoices(filters: {
  search?: string;
  clientId?: string;
  warehouseId?: string;
  status?: InvoiceStatus;
  paymentStatus?: InvoicePaymentStatus;
  dateFrom?: Date;
  dateTo?: Date;
}) {
  const dateTo = filters.dateTo ? new Date(filters.dateTo) : undefined;
  if (dateTo) {
    dateTo.setHours(23, 59, 59, 999);
  }

  const invoices = await prisma.salesInvoice.findMany({
    where: {
      clientId: filters.clientId,
      warehouseId: filters.warehouseId,
      status: filters.status,
      paymentStatus: filters.paymentStatus,
      issueDate: {
        gte: filters.dateFrom,
        lte: dateTo,
      },
      OR: filters.search
        ? [
            { invoiceNumber: contains(filters.search) },
            { client: { companyName: contains(filters.search) } },
            { warehouse: { name: contains(filters.search) } },
          ]
        : undefined,
    },
    include: {
      client: true,
      warehouse: true,
      items: {
        include: {
          product: true,
        },
      },
    },
    orderBy: [{ issueDate: "desc" }, { createdAt: "desc" }],
  });

  return invoices.map(mapSalesInvoice);
}

export async function listPayments(filters: {
  search?: string;
  direction?: PaymentDirection;
  clientId?: string;
  supplierId?: string;
  dateFrom?: Date;
  dateTo?: Date;
}) {
  const dateTo = filters.dateTo ? new Date(filters.dateTo) : undefined;
  if (dateTo) {
    dateTo.setHours(23, 59, 59, 999);
  }

  const payments = await prisma.payment.findMany({
    where: {
      direction: filters.direction,
      clientId: filters.clientId,
      supplierId: filters.supplierId,
      paymentDate: {
        gte: filters.dateFrom,
        lte: dateTo,
      },
      OR: filters.search
        ? [
            { paymentNumber: contains(filters.search) },
            { client: { companyName: contains(filters.search) } },
            { supplier: { companyName: contains(filters.search) } },
            { salesInvoice: { invoiceNumber: contains(filters.search) } },
            { purchaseInvoice: { invoiceNumber: contains(filters.search) } },
          ]
        : undefined,
    },
    include: {
      paymentMethod: true,
      client: true,
      supplier: true,
      salesInvoice: true,
      purchaseInvoice: true,
    },
    orderBy: [{ paymentDate: "desc" }, { createdAt: "desc" }],
  });

  return payments.map(mapPayment);
}

export async function getPurchaseInvoiceById(id: string) {
  const invoice = await prisma.purchaseInvoice.findUnique({
    where: { id },
    include: {
      supplier: true,
      warehouse: true,
      items: {
        include: {
          product: true,
        },
      },
    },
  });

  if (!invoice) {
    throw notFound("Purchase invoice not found");
  }

  return mapPurchaseInvoice(invoice);
}

export async function getSalesInvoiceById(id: string) {
  const invoice = await prisma.salesInvoice.findUnique({
    where: { id },
    include: {
      client: true,
      warehouse: true,
      items: {
        include: {
          product: true,
        },
      },
    },
  });

  if (!invoice) {
    throw notFound("Sales invoice not found");
  }

  return mapSalesInvoice(invoice);
}

export async function getPaymentById(id: string) {
  const payment = await prisma.payment.findUnique({
    where: { id },
    include: {
      paymentMethod: true,
      client: true,
      supplier: true,
      salesInvoice: true,
      purchaseInvoice: true,
    },
  });

  if (!payment) {
    throw notFound("Payment not found");
  }

  return mapPayment(payment);
}

export async function validatePurchaseInvoice(id: string, validatedById?: string | null) {
  return prisma.$transaction(async (transaction) => {
    const invoice = await transaction.purchaseInvoice.findUnique({
      where: { id },
      include: {
        supplier: true,
        warehouse: true,
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    if (!invoice) {
      throw notFound("Purchase invoice not found");
    }

    if (invoice.status === "POSTED") {
      throw badRequest("Purchase invoice is already posted");
    }

    if (invoice.status === "CANCELLED") {
      throw badRequest("Cancelled purchase invoice cannot be validated");
    }

    const lock = await transaction.purchaseInvoice.updateMany({
      where: {
        id,
        status: "DRAFT",
      },
      data: {
        status: "POSTED",
      },
    });

    if (lock.count === 0) {
      throw badRequest("Purchase invoice cannot be validated");
    }

    for (const line of invoice.items) {
      await applyStockDeltaTransaction(transaction, {
        productId: line.productId,
        warehouseId: invoice.warehouseId,
        quantityDelta: decimalToNumber(line.quantity),
        type: "PURCHASE_IN",
        notes: `Purchase invoice ${invoice.invoiceNumber}`,
        referenceType: "PURCHASE_INVOICE",
        referenceId: invoice.id,
        createdById: validatedById ?? null,
      });
    }

    const totalAmount = decimalToNumber(invoice.totalAmount);
    await transaction.supplier.update({
      where: { id: invoice.supplierId },
      data: {
        currentBalance: {
          increment: totalAmount,
        },
      },
    });

    await transaction.accountLedgerEntry.create({
      data: {
        partnerType: "SUPPLIER",
        supplierId: invoice.supplierId,
        documentId: null,
        entryDate: invoice.issueDate,
        description: `Posted purchase invoice ${invoice.invoiceNumber}`,
        debitAmount: 0,
        creditAmount: totalAmount,
      },
    });

    const posted = await transaction.purchaseInvoice.findUnique({
      where: { id },
      include: {
        supplier: true,
        warehouse: true,
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    if (!posted) {
      throw notFound("Purchase invoice not found");
    }

    return mapPurchaseInvoice(posted);
  });
}

export async function validateSalesInvoice(id: string, validatedById?: string | null) {
  return prisma.$transaction(async (transaction) => {
    const invoice = await transaction.salesInvoice.findUnique({
      where: { id },
      include: {
        client: true,
        warehouse: true,
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    if (!invoice) {
      throw notFound("Sales invoice not found");
    }

    if (invoice.status === "POSTED") {
      throw badRequest("Sales invoice is already posted");
    }

    if (invoice.status === "CANCELLED") {
      throw badRequest("Cancelled sales invoice cannot be validated");
    }

    const totalAmount = decimalToNumber(invoice.totalAmount);
    const creditLimit = decimalToNumber(invoice.client.creditLimit);
    const projectedBalance = decimalToNumber(invoice.client.currentBalance) + totalAmount;

    if (creditLimit > 0 && projectedBalance > creditLimit) {
      throw badRequest(`Client credit limit exceeded for ${invoice.client.companyName}`);
    }

    const lock = await transaction.salesInvoice.updateMany({
      where: {
        id,
        status: "DRAFT",
      },
      data: {
        status: "POSTED",
      },
    });

    if (lock.count === 0) {
      throw badRequest("Sales invoice cannot be validated");
    }

    for (const line of invoice.items) {
      await applyStockDeltaTransaction(transaction, {
        productId: line.productId,
        warehouseId: invoice.warehouseId,
        quantityDelta: -decimalToNumber(line.quantity),
        type: "SALE_OUT",
        notes: `Sales invoice ${invoice.invoiceNumber}`,
        referenceType: "SALES_INVOICE",
        referenceId: invoice.id,
        createdById: validatedById ?? null,
      });
    }

    await adjustPartnerBalanceTransaction(transaction, {
      partnerType: "CLIENT",
      partnerId: invoice.clientId,
      balanceDelta: totalAmount,
    });

    await recordPartnerLedgerEntryTransaction(transaction, {
      partnerType: "CLIENT",
      partnerId: invoice.clientId,
      documentId: null,
      entryDate: invoice.issueDate,
      description: `Posted sales invoice ${invoice.invoiceNumber}`,
      debitAmount: totalAmount,
      creditAmount: 0,
    });

    const posted = await transaction.salesInvoice.findUnique({
      where: { id },
      include: {
        client: true,
        warehouse: true,
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    if (!posted) {
      throw notFound("Sales invoice not found");
    }

    return mapSalesInvoice(posted);
  });
}

export async function createPurchaseInvoice(input: {
  supplierId: string;
  warehouseId: string;
  issueDate: Date;
  dueDate?: Date | null;
  status: InvoiceStatus;
  notes?: string | null;
  createdById?: string | null;
  items: Array<{
    productId: string;
    quantity: number;
    unitPrice: number;
    discountAmount: number;
    taxRate: number;
  }>;
}) {
  return prisma.$transaction(async (transaction) => {
    const supplier = await transaction.supplier.findUnique({ where: { id: input.supplierId } });
    const warehouse = await transaction.warehouse.findUnique({ where: { id: input.warehouseId } });

    if (!supplier) {
      throw notFound("Supplier not found");
    }

    if (!warehouse) {
      throw notFound("Warehouse not found");
    }

    const products = await loadProductsMap(transaction, input.items);
    const lines = computeInvoiceLines(input.items, products);
    const subtotal = round2(lines.reduce((sum, item) => sum + item.lineSubtotal, 0));
    const taxAmount = round2(lines.reduce((sum, item) => sum + item.lineTaxAmount, 0));
    const totalAmount = round2(subtotal + taxAmount);

    const invoice = await transaction.purchaseInvoice.create({
      data: {
        invoiceNumber: await buildCommerceDocumentNumberTransaction(transaction, "PI", input.issueDate),
        supplierId: input.supplierId,
        warehouseId: input.warehouseId,
        createdById: input.createdById ?? null,
        issueDate: input.issueDate,
        dueDate: input.dueDate ?? null,
        status: input.status,
        paymentStatus: "UNPAID",
        subtotal,
        taxAmount,
        totalAmount,
        paidAmount: 0,
        notes: input.notes ?? null,
        items: {
          create: lines.map((line) => ({
            productId: line.productId,
            quantity: line.quantity,
            unitPrice: line.unitPrice,
            discountAmount: line.discountAmount,
            taxRate: line.taxRate,
            lineSubtotal: line.lineSubtotal,
            lineTaxAmount: line.lineTaxAmount,
            lineTotal: line.lineTotal,
          })),
        },
      },
      include: {
        supplier: true,
        warehouse: true,
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    if (input.status === "POSTED") {
      for (const line of lines) {
        await applyStockDeltaTransaction(transaction, {
          productId: line.productId,
          warehouseId: input.warehouseId,
          quantityDelta: line.quantity,
          type: "PURCHASE_IN",
          notes: `Purchase invoice ${invoice.invoiceNumber}`,
          referenceType: "PURCHASE_INVOICE",
          referenceId: invoice.id,
          createdById: input.createdById ?? null,
        });
      }

      await transaction.supplier.update({
        where: { id: input.supplierId },
        data: {
          currentBalance: {
            increment: totalAmount,
          },
        },
      });

      await transaction.accountLedgerEntry.create({
        data: {
          partnerType: "SUPPLIER",
          supplierId: input.supplierId,
          documentId: null,
          entryDate: input.issueDate,
          description: `Posted purchase invoice ${invoice.invoiceNumber}`,
          debitAmount: 0,
          creditAmount: totalAmount,
        },
      });
    }

    return {
      id: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      supplierId: invoice.supplierId,
      supplierName: invoice.supplier.companyName,
      warehouseId: invoice.warehouseId,
      warehouseName: invoice.warehouse.name,
      issueDate: invoice.issueDate.toISOString(),
      dueDate: toIsoString(invoice.dueDate),
      status: invoice.status,
      paymentStatus: invoice.paymentStatus,
      subtotal: decimalToNumber(invoice.subtotal),
      taxAmount: decimalToNumber(invoice.taxAmount),
      totalAmount: decimalToNumber(invoice.totalAmount),
      paidAmount: decimalToNumber(invoice.paidAmount),
      balanceDue: decimalToNumber(invoice.totalAmount),
      notes: invoice.notes,
      createdAt: invoice.createdAt.toISOString(),
      items: invoice.items.map(mapInvoiceLine),
    };
  });
}

export async function createSalesInvoice(input: {
  clientId: string;
  warehouseId: string;
  issueDate: Date;
  dueDate?: Date | null;
  status: InvoiceStatus;
  deliveryStatus: DeliveryStatus;
  notes?: string | null;
  createdById?: string | null;
  items: Array<{
    productId: string;
    quantity: number;
    unitPrice: number;
    discountAmount: number;
    taxRate: number;
  }>;
}) {
  return prisma.$transaction(async (transaction) => {
    const client = await transaction.client.findUnique({ where: { id: input.clientId } });
    const warehouse = await transaction.warehouse.findUnique({ where: { id: input.warehouseId } });

    if (!client) {
      throw notFound("Client not found");
    }

    if (!warehouse) {
      throw notFound("Warehouse not found");
    }

    const products = await loadProductsMap(transaction, input.items);
    const lines = computeInvoiceLines(input.items, products);
    const subtotal = round2(lines.reduce((sum, item) => sum + item.lineSubtotal, 0));
    const taxAmount = round2(lines.reduce((sum, item) => sum + item.lineTaxAmount, 0));
    const totalAmount = round2(subtotal + taxAmount);

    if (input.status === "POSTED" && decimalToNumber(client.creditLimit) > 0) {
      const projectedBalance = decimalToNumber(client.currentBalance) + totalAmount;

      if (projectedBalance > decimalToNumber(client.creditLimit)) {
        throw badRequest(`Client credit limit exceeded for ${client.companyName}`);
      }
    }

    const invoice = await transaction.salesInvoice.create({
      data: {
        invoiceNumber: await buildCommerceDocumentNumberTransaction(transaction, "SI", input.issueDate),
        clientId: input.clientId,
        warehouseId: input.warehouseId,
        createdById: input.createdById ?? null,
        issueDate: input.issueDate,
        dueDate: input.dueDate ?? null,
        status: input.status,
        paymentStatus: "UNPAID",
        deliveryStatus: input.deliveryStatus,
        subtotal,
        taxAmount,
        totalAmount,
        paidAmount: 0,
        notes: input.notes ?? null,
        items: {
          create: lines.map((line) => ({
            productId: line.productId,
            quantity: line.quantity,
            unitPrice: line.unitPrice,
            discountAmount: line.discountAmount,
            taxRate: line.taxRate,
            lineSubtotal: line.lineSubtotal,
            lineTaxAmount: line.lineTaxAmount,
            lineTotal: line.lineTotal,
          })),
        },
      },
      include: {
        client: true,
        warehouse: true,
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    if (input.status === "POSTED") {
      for (const line of lines) {
        await applyStockDeltaTransaction(transaction, {
          productId: line.productId,
          warehouseId: input.warehouseId,
          quantityDelta: -line.quantity,
          type: "SALE_OUT",
          notes: `Sales invoice ${invoice.invoiceNumber}`,
          referenceType: "SALES_INVOICE",
          referenceId: invoice.id,
          createdById: input.createdById ?? null,
        });
      }

      await adjustPartnerBalanceTransaction(transaction, {
        partnerType: "CLIENT",
        partnerId: input.clientId,
        balanceDelta: totalAmount,
      });

      await recordPartnerLedgerEntryTransaction(transaction, {
        partnerType: "CLIENT",
        partnerId: input.clientId,
        documentId: null,
        entryDate: input.issueDate,
        description: `Posted sales invoice ${invoice.invoiceNumber}`,
        debitAmount: totalAmount,
        creditAmount: 0,
      });
    }

    return {
      id: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      clientId: invoice.clientId,
      clientName: invoice.client.companyName,
      warehouseId: invoice.warehouseId,
      warehouseName: invoice.warehouse.name,
      issueDate: invoice.issueDate.toISOString(),
      dueDate: toIsoString(invoice.dueDate),
      status: invoice.status,
      paymentStatus: invoice.paymentStatus,
      deliveryStatus: invoice.deliveryStatus,
      subtotal: decimalToNumber(invoice.subtotal),
      taxAmount: decimalToNumber(invoice.taxAmount),
      totalAmount: decimalToNumber(invoice.totalAmount),
      paidAmount: decimalToNumber(invoice.paidAmount),
      balanceDue: decimalToNumber(invoice.totalAmount),
      notes: invoice.notes,
      createdAt: invoice.createdAt.toISOString(),
      items: invoice.items.map(mapInvoiceLine),
    };
  });
}

export async function createPayment(input: {
  direction: PaymentDirection;
  paymentMethodId: string;
  clientId?: string | null;
  supplierId?: string | null;
  salesInvoiceId?: string | null;
  purchaseInvoiceId?: string | null;
  paymentDate: Date;
  amount: number;
  notes?: string | null;
  createdById?: string | null;
}) {
  return prisma.$transaction(async (transaction) => {
    const paymentMethod = await transaction.paymentMethod.findUnique({
      where: { id: input.paymentMethodId },
    });

    if (!paymentMethod || !paymentMethod.isActive) {
      throw badRequest("Selected payment method does not exist");
    }

    let clientId = input.clientId ?? null;
    let supplierId = input.supplierId ?? null;
    let salesInvoiceId = input.salesInvoiceId ?? null;
    let purchaseInvoiceId = input.purchaseInvoiceId ?? null;

    if (input.direction === "INBOUND") {
      if (!clientId && !salesInvoiceId) {
        throw badRequest("Inbound payments require a client or sales invoice");
      }

      if (salesInvoiceId) {
        await lockSalesInvoiceRow(transaction, salesInvoiceId);
        const invoice = await transaction.salesInvoice.findUnique({
          where: { id: salesInvoiceId },
          include: { client: true },
        });

        if (!invoice) {
          throw notFound("Sales invoice not found");
        }

        if (invoice.status !== "POSTED") {
          throw badRequest("Payments can only be linked to posted sales invoices");
        }

        const balanceDue = round2(decimalToNumber(invoice.totalAmount) - decimalToNumber(invoice.paidAmount));
        if (input.amount > balanceDue) {
          throw badRequest("Payment amount exceeds the remaining invoice balance");
        }

        clientId = invoice.clientId;
        const nextPaid = round2(decimalToNumber(invoice.paidAmount) + input.amount);
        await transaction.salesInvoice.update({
          where: { id: invoice.id },
          data: {
            paidAmount: nextPaid,
            paymentStatus: paymentStatusFromAmounts(decimalToNumber(invoice.totalAmount), nextPaid),
          },
        });
      }

      const client = await transaction.client.findUnique({ where: { id: clientId! } });
      if (!client) {
        throw notFound("Client not found");
      }

      await lockClientRow(transaction, client.id);
      const lockedClient = await transaction.client.findUnique({ where: { id: client.id } });
      if (!lockedClient) {
        throw notFound("Client not found");
      }

      if (input.amount > decimalToNumber(lockedClient.currentBalance)) {
        throw badRequest("Payment amount exceeds the client balance");
      }

      await adjustPartnerBalanceTransaction(transaction, {
        partnerType: "CLIENT",
        partnerId: lockedClient.id,
        balanceDelta: -input.amount,
      });
    } else {
      if (!supplierId && !purchaseInvoiceId) {
        throw badRequest("Outbound payments require a supplier or purchase invoice");
      }

      if (purchaseInvoiceId) {
        await lockPurchaseInvoiceRow(transaction, purchaseInvoiceId);
        const invoice = await transaction.purchaseInvoice.findUnique({
          where: { id: purchaseInvoiceId },
          include: { supplier: true },
        });

        if (!invoice) {
          throw notFound("Purchase invoice not found");
        }

        if (invoice.status !== "POSTED") {
          throw badRequest("Payments can only be linked to posted purchase invoices");
        }

        const balanceDue = round2(decimalToNumber(invoice.totalAmount) - decimalToNumber(invoice.paidAmount));
        if (input.amount > balanceDue) {
          throw badRequest("Payment amount exceeds the remaining invoice balance");
        }

        supplierId = invoice.supplierId;
        const nextPaid = round2(decimalToNumber(invoice.paidAmount) + input.amount);
        await transaction.purchaseInvoice.update({
          where: { id: invoice.id },
          data: {
            paidAmount: nextPaid,
            paymentStatus: paymentStatusFromAmounts(decimalToNumber(invoice.totalAmount), nextPaid),
          },
        });
      }

      const supplier = await transaction.supplier.findUnique({ where: { id: supplierId! } });
      if (!supplier) {
        throw notFound("Supplier not found");
      }

      await lockSupplierRow(transaction, supplier.id);
      const lockedSupplier = await transaction.supplier.findUnique({ where: { id: supplier.id } });
      if (!lockedSupplier) {
        throw notFound("Supplier not found");
      }

      if (input.amount > decimalToNumber(lockedSupplier.currentBalance)) {
        throw badRequest("Payment amount exceeds the supplier balance");
      }

      await transaction.supplier.update({
        where: { id: lockedSupplier.id },
        data: {
          currentBalance: {
            decrement: input.amount,
          },
        },
      });
    }

    const payment = await transaction.payment.create({
      data: {
        paymentNumber: await buildCommerceDocumentNumberTransaction(transaction, "PAY", input.paymentDate),
        direction: input.direction,
        paymentMethodId: input.paymentMethodId,
        clientId,
        supplierId,
        salesInvoiceId,
        purchaseInvoiceId,
        createdById: input.createdById ?? null,
        paymentDate: input.paymentDate,
        amount: round2(input.amount),
        notes: input.notes ?? null,
      },
      include: {
        paymentMethod: true,
        client: true,
        supplier: true,
        salesInvoice: true,
        purchaseInvoice: true,
      },
    });

    await transaction.accountLedgerEntry.create({
      data: {
        partnerType: input.direction === "INBOUND" ? "CLIENT" : "SUPPLIER",
        clientId,
        supplierId,
        paymentId: payment.id,
        entryDate: input.paymentDate,
        description: `Registered payment ${payment.paymentNumber}`,
        debitAmount: input.direction === "OUTBOUND" ? round2(input.amount) : 0,
        creditAmount: input.direction === "INBOUND" ? round2(input.amount) : 0,
      },
    });

    return {
      id: payment.id,
      paymentNumber: payment.paymentNumber,
      direction: payment.direction,
      paymentMethodId: payment.paymentMethodId,
      paymentMethodName: payment.paymentMethod.name,
      clientId: payment.clientId,
      clientName: payment.client?.companyName ?? null,
      supplierId: payment.supplierId,
      supplierName: payment.supplier?.companyName ?? null,
      salesInvoiceId: payment.salesInvoiceId,
      salesInvoiceNumber: payment.salesInvoice?.invoiceNumber ?? null,
      purchaseInvoiceId: payment.purchaseInvoiceId,
      purchaseInvoiceNumber: payment.purchaseInvoice?.invoiceNumber ?? null,
      paymentDate: payment.paymentDate.toISOString(),
      amount: decimalToNumber(payment.amount),
      notes: payment.notes,
      createdAt: payment.createdAt.toISOString(),
    };
  });
}
