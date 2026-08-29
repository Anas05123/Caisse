import {
  AccountPartnerType,
  BusinessDocumentStatus,
  BusinessDocumentType,
  DocumentDomain,
  DocumentLinkType,
  Prisma,
} from "@prisma/client";

import { badRequest, notFound } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import { decimalToNumber, toIsoString } from "../../lib/serialize.js";
import { applyStockDeltaTransaction } from "../inventory/inventory.service.js";
import { recordAuditLog, type AuditContext } from "../audit/audit.service.js";
import { EInvoicingService } from "../einvoicing/einvoicing.service.js";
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

function defaultDocumentPrefix(type: BusinessDocumentType) {
  switch (type) {
    case "QUOTATION":
      return "DEV";
    case "CLIENT_ORDER":
      return "BC";
    case "DELIVERY_NOTE":
      return "BL";
    case "SALES_INVOICE":
      return "FAC";
    case "PROFORMA_INVOICE":
      return "PRO";
    case "CREDIT_NOTE":
      return "AVR";
    case "SUPPLIER_ORDER":
      return "CF";
    case "GOODS_RECEIPT":
      return "BR";
    case "SUPPLIER_INVOICE":
      return "FA";
  }
}

async function buildDocumentNumber(type: BusinessDocumentType, issueDate = new Date()) {
  return buildDocumentNumberTransaction(prisma, type, issueDate);
}

async function buildDocumentNumberTransaction(
  transaction: Prisma.TransactionClient,
  type: BusinessDocumentType,
  issueDate = new Date(),
) {
  const year = issueDate.getFullYear();
  const yearStart = new Date(year, 0, 1);
  const nextYearStart = new Date(year + 1, 0, 1);
  const fiscalSettings = await transaction.fiscalSettings.findUnique({ where: { id: "default" } });

  const configuredPrefix = (() => {
    switch (type) {
      case "QUOTATION":
        return fiscalSettings?.quotationPrefix;
      case "CLIENT_ORDER":
        return fiscalSettings?.clientOrderPrefix;
      case "DELIVERY_NOTE":
        return fiscalSettings?.deliveryPrefix;
      case "SALES_INVOICE":
        return fiscalSettings?.invoicePrefix;
      case "SUPPLIER_ORDER":
        return fiscalSettings?.purchaseOrderPrefix;
      case "SUPPLIER_INVOICE":
        return fiscalSettings?.supplierInvoicePrefix;
      default:
        return undefined;
    }
  })();

  const prefix = configuredPrefix ?? defaultDocumentPrefix(type);
  await transaction.$executeRaw`
    SELECT pg_advisory_xact_lock(hashtext(${`business-document-number:${type}:${year}`}))
  `;

  const count = await transaction.businessDocument.count({
    where: {
      type,
      issueDate: {
        gte: yearStart,
        lt: nextYearStart,
      },
    },
  });

  return `${prefix}${String(count + 1).padStart(5, "0")}/${year}`;
}

function domainForType(type: BusinessDocumentType): DocumentDomain {
  return ["SUPPLIER_ORDER", "GOODS_RECEIPT", "SUPPLIER_INVOICE"].includes(type) ? "PURCHASE" : "SALES";
}

function requiresClient(type: BusinessDocumentType) {
  return ["QUOTATION", "CLIENT_ORDER", "DELIVERY_NOTE", "SALES_INVOICE", "PROFORMA_INVOICE", "CREDIT_NOTE"].includes(type);
}

function requiresSupplier(type: BusinessDocumentType) {
  return ["SUPPLIER_ORDER", "GOODS_RECEIPT", "SUPPLIER_INVOICE"].includes(type);
}

function requiresWarehouse(type: BusinessDocumentType) {
  return ["DELIVERY_NOTE", "GOODS_RECEIPT", "CLIENT_ORDER", "SUPPLIER_ORDER", "SALES_INVOICE", "SUPPLIER_INVOICE"].includes(type);
}

function stockImpactType(type: BusinessDocumentType) {
  if (type === "DELIVERY_NOTE") {
    return "SALE_OUT" as const;
  }

  if (type === "GOODS_RECEIPT") {
    return "PURCHASE_IN" as const;
  }

  return null;
}

async function lockBusinessDocumentRow(transaction: Prisma.TransactionClient, id: string) {
  const rows = await transaction.$queryRaw<Array<{ id: string }>>`
    SELECT "id"
    FROM "BusinessDocument"
    WHERE "id" = ${id}
    FOR UPDATE
  `;

  return rows.length > 0;
}

function mapDocumentLine(line: {
  id: string;
  productId: string;
  product: { code: string; name: string };
  description: string | null;
  quantity: Prisma.Decimal;
  fulfilledQuantity: Prisma.Decimal;
  unitPrice: Prisma.Decimal;
  discountAmount: Prisma.Decimal;
  taxRate: Prisma.Decimal;
  lineSubtotal: Prisma.Decimal;
  lineTaxAmount: Prisma.Decimal;
  lineTotal: Prisma.Decimal;
}) {
  return {
    id: line.id,
    productId: line.productId,
    productCode: line.product.code,
    productName: line.product.name,
    description: line.description,
    quantity: decimalToNumber(line.quantity),
    fulfilledQuantity: decimalToNumber(line.fulfilledQuantity),
    unitPrice: decimalToNumber(line.unitPrice),
    discountAmount: decimalToNumber(line.discountAmount),
    taxRate: decimalToNumber(line.taxRate),
    lineSubtotal: decimalToNumber(line.lineSubtotal),
    lineTaxAmount: decimalToNumber(line.lineTaxAmount),
    lineTotal: decimalToNumber(line.lineTotal),
  };
}

function mapDocumentLink(link: {
  id: string;
  sourceDocumentId: string;
  targetDocumentId: string;
  sourceDocument: { documentNumber: string; type: BusinessDocumentType };
  targetDocument: { documentNumber: string; type: BusinessDocumentType };
  linkType: DocumentLinkType;
  createdAt: Date;
}) {
  return {
    id: link.id,
    sourceDocumentId: link.sourceDocumentId,
    targetDocumentId: link.targetDocumentId,
    sourceDocumentNumber: link.sourceDocument.documentNumber,
    targetDocumentNumber: link.targetDocument.documentNumber,
    sourceType: link.sourceDocument.type,
    targetType: link.targetDocument.type,
    linkType: link.linkType,
    createdAt: link.createdAt.toISOString(),
  };
}

function deriveSettlementStatus(document: {
  status: BusinessDocumentStatus;
  outgoingLinks: Array<{ targetDocument: { type: BusinessDocumentType } }>;
}) {
  if (document.status === "CANCELLED") {
    return "UNPAID" as const;
  }

  const hasGeneratedInvoice = document.outgoingLinks.some((link) => link.targetDocument.type === "SALES_INVOICE");

  if (hasGeneratedInvoice) {
    return "PARTIAL" as const;
  }

  return "UNPAID" as const;
}

function mapBusinessDocument(document: {
  id: string;
  documentNumber: string;
  domain: DocumentDomain;
  type: BusinessDocumentType;
  status: BusinessDocumentStatus;
  issueDate: Date;
  dueDate: Date | null;
  clientId: string | null;
  client: { companyName: string } | null;
  supplierId: string | null;
  supplier: { companyName: string } | null;
  warehouseId: string | null;
  warehouse: { name: string } | null;
  createdBy: { fullName: string } | null;
  validatedBy: { fullName: string } | null;
  subtotal: Prisma.Decimal;
  taxAmount: Prisma.Decimal;
  totalAmount: Prisma.Decimal;
  notes: string | null;
  validatedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  lines: Array<{
    id: string;
    productId: string;
    product: { code: string; name: string };
    description: string | null;
    quantity: Prisma.Decimal;
    fulfilledQuantity: Prisma.Decimal;
    unitPrice: Prisma.Decimal;
    discountAmount: Prisma.Decimal;
    taxRate: Prisma.Decimal;
    lineSubtotal: Prisma.Decimal;
    lineTaxAmount: Prisma.Decimal;
    lineTotal: Prisma.Decimal;
  }>;
  outgoingLinks: Array<{
    id: string;
    sourceDocumentId: string;
    targetDocumentId: string;
    sourceDocument: { documentNumber: string; type: BusinessDocumentType };
    targetDocument: { documentNumber: string; type: BusinessDocumentType };
    linkType: DocumentLinkType;
    createdAt: Date;
  }>;
  incomingLinks: Array<{
    id: string;
    sourceDocumentId: string;
    targetDocumentId: string;
    sourceDocument: { documentNumber: string; type: BusinessDocumentType };
    targetDocument: { documentNumber: string; type: BusinessDocumentType };
    linkType: DocumentLinkType;
    createdAt: Date;
  }>;
}) {
  return {
    id: document.id,
    documentNumber: document.documentNumber,
    domain: document.domain,
    type: document.type,
    status: document.status,
    issueDate: document.issueDate.toISOString(),
    dueDate: toIsoString(document.dueDate),
    clientId: document.clientId,
    clientName: document.client?.companyName ?? null,
    supplierId: document.supplierId,
    supplierName: document.supplier?.companyName ?? null,
    warehouseId: document.warehouseId,
    warehouseName: document.warehouse?.name ?? null,
    createdByName: document.createdBy?.fullName ?? null,
    validatedByName: document.validatedBy?.fullName ?? null,
    subtotal: decimalToNumber(document.subtotal),
    taxAmount: decimalToNumber(document.taxAmount),
    totalAmount: decimalToNumber(document.totalAmount),
    notes: document.notes,
    validatedAt: toIsoString(document.validatedAt),
    createdAt: document.createdAt.toISOString(),
    updatedAt: document.updatedAt.toISOString(),
    lines: document.lines.map(mapDocumentLine),
    outgoingLinks: document.outgoingLinks.map(mapDocumentLink),
    incomingLinks: document.incomingLinks.map(mapDocumentLink),
  };
}

async function ensureDocumentParties(
  transaction: Prisma.TransactionClient,
  input: {
    type: BusinessDocumentType;
    clientId?: string | null;
    supplierId?: string | null;
    warehouseId?: string | null;
  },
) {
  if (requiresClient(input.type) && !input.clientId) {
    throw badRequest("This document type requires a client");
  }

  if (requiresSupplier(input.type) && !input.supplierId) {
    throw badRequest("This document type requires a supplier");
  }

  if (requiresWarehouse(input.type) && !input.warehouseId) {
    throw badRequest("This document type requires a warehouse");
  }

  if (input.clientId) {
    const client = await transaction.client.findUnique({ where: { id: input.clientId } });
    if (!client) {
      throw notFound("Client not found");
    }
  }

  if (input.supplierId) {
    const supplier = await transaction.supplier.findUnique({ where: { id: input.supplierId } });
    if (!supplier) {
      throw notFound("Supplier not found");
    }
  }

  if (input.warehouseId) {
    const warehouse = await transaction.warehouse.findUnique({ where: { id: input.warehouseId } });
    if (!warehouse) {
      throw notFound("Warehouse not found");
    }
  }
}

async function loadProductsMap(
  transaction: Prisma.TransactionClient,
  lines: Array<{ productId: string }>,
) {
  const productIds = [...new Set(lines.map((line) => line.productId))];
  const products = await transaction.product.findMany({
    where: { id: { in: productIds } },
  });

  if (products.length !== productIds.length) {
    throw badRequest("One or more products do not exist");
  }

  return new Map(products.map((product) => [product.id, product]));
}

function computeLines(
  lines: Array<{
    productId: string;
    description?: string | null;
    quantity: number;
    unitPrice: number;
    discountAmount: number;
    taxRate: number;
  }>,
) {
  return lines.map((line) => {
    const quantity = round3(line.quantity);
    const unitPrice = round2(line.unitPrice);
    const discountAmount = round2(line.discountAmount);
    const gross = round2(quantity * unitPrice);
    const lineSubtotal = round2(gross - discountAmount);

    if (lineSubtotal < 0) {
      throw badRequest("Discount cannot exceed line total");
    }

    const lineTaxAmount = round2(lineSubtotal * (line.taxRate / 100));
    const lineTotal = round2(lineSubtotal + lineTaxAmount);

    return {
      ...line,
      quantity,
      unitPrice,
      discountAmount,
      taxRate: round2(line.taxRate),
      lineSubtotal,
      lineTaxAmount,
      lineTotal,
    };
  });
}

function ensureUniqueLineProducts(lines: Array<{ productId: string }>) {
  const seen = new Set<string>();

  for (const line of lines) {
    if (seen.has(line.productId)) {
      throw badRequest("The same product cannot appear twice in one document");
    }

    seen.add(line.productId);
  }
}

function allowedTargets(type: BusinessDocumentType): BusinessDocumentType[] {
  switch (type) {
    case "QUOTATION":
      return ["CLIENT_ORDER", "PROFORMA_INVOICE"];
    case "CLIENT_ORDER":
      return ["DELIVERY_NOTE", "SALES_INVOICE"];
    case "DELIVERY_NOTE":
      return ["SALES_INVOICE"];
    case "SALES_INVOICE":
      return ["CREDIT_NOTE"];
    case "SUPPLIER_ORDER":
      return ["GOODS_RECEIPT", "SUPPLIER_INVOICE"];
    case "GOODS_RECEIPT":
      return ["SUPPLIER_INVOICE"];
    default:
      return [];
  }
}

export async function listBusinessDocuments(filters: {
  search?: string;
  domain?: DocumentDomain;
  type?: BusinessDocumentType;
  status?: BusinessDocumentStatus;
  clientId?: string;
  supplierId?: string;
  warehouseId?: string;
}) {
  const documents = await prisma.businessDocument.findMany({
    where: {
      domain: filters.domain,
      type: filters.type,
      status: filters.status,
      clientId: filters.clientId,
      supplierId: filters.supplierId,
      warehouseId: filters.warehouseId,
      OR: filters.search
        ? [
            { documentNumber: contains(filters.search) },
            { client: { companyName: contains(filters.search) } },
            { supplier: { companyName: contains(filters.search) } },
            { warehouse: { name: contains(filters.search) } },
          ]
        : undefined,
    },
    include: {
      client: true,
      supplier: true,
      warehouse: true,
      createdBy: { select: { fullName: true } },
      validatedBy: { select: { fullName: true } },
      lines: { include: { product: true } },
      outgoingLinks: {
        include: {
          sourceDocument: { select: { documentNumber: true, type: true } },
          targetDocument: { select: { documentNumber: true, type: true } },
        },
      },
      incomingLinks: {
        include: {
          sourceDocument: { select: { documentNumber: true, type: true } },
          targetDocument: { select: { documentNumber: true, type: true } },
        },
      },
    },
    orderBy: [{ issueDate: "desc" }, { createdAt: "desc" }],
  });

  return documents.map(mapBusinessDocument);
}

export async function listDeliveryNoteRegistry(filters: {
  search?: string;
  dateFrom?: Date;
  dateTo?: Date;
  settlementStatus?: "UNPAID" | "PARTIAL" | "PAID";
}) {
  const dateTo = filters.dateTo ? new Date(filters.dateTo) : undefined;
  if (dateTo) {
    dateTo.setHours(23, 59, 59, 999);
  }
  const normalizedSearch = filters.search?.trim();
  const statusSearch = normalizedSearch?.toUpperCase();
  const amountSearch = normalizedSearch && Number.isFinite(Number(normalizedSearch.replace(",", ".")))
    ? Number(normalizedSearch.replace(",", "."))
    : null;

  const documents = await prisma.businessDocument.findMany({
    where: {
      type: "DELIVERY_NOTE",
      issueDate: {
        gte: filters.dateFrom,
        lte: dateTo,
      },
      OR: normalizedSearch
        ? [
            { documentNumber: contains(normalizedSearch) },
            { client: { code: contains(normalizedSearch) } },
            { client: { companyName: contains(normalizedSearch) } },
            { warehouse: { name: contains(normalizedSearch) } },
            ...(statusSearch && ["DRAFT", "VALIDATED", "CANCELLED"].includes(statusSearch)
              ? [{ status: statusSearch as BusinessDocumentStatus }]
              : []),
          ]
        : undefined,
    },
    include: {
      client: { select: { id: true, code: true, companyName: true } },
      warehouse: { select: { id: true, name: true } },
      outgoingLinks: {
        include: {
          targetDocument: { select: { type: true } },
        },
      },
    },
    orderBy: [{ issueDate: "desc" }, { createdAt: "desc" }],
  });

  const items = documents
    .map((document) => ({
      id: document.id,
      documentNumber: document.documentNumber,
      issueDate: document.issueDate.toISOString(),
      dueDate: toIsoString(document.dueDate),
      clientId: document.clientId,
      clientCode: document.client?.code ?? null,
      clientName: document.client?.companyName ?? null,
      warehouseId: document.warehouseId,
      warehouseName: document.warehouse?.name ?? null,
      subtotal: decimalToNumber(document.subtotal),
      taxAmount: decimalToNumber(document.taxAmount),
      totalAmount: decimalToNumber(document.totalAmount),
      status: document.status,
      settlementStatus: deriveSettlementStatus(document),
    }))
    .filter((item) => {
      if (filters.settlementStatus && item.settlementStatus !== filters.settlementStatus) {
        return false;
      }

      if (amountSearch !== null && !Number.isNaN(amountSearch)) {
        const roundedSearch = round2(amountSearch);
        const amountMatches = [item.subtotal, item.taxAmount, item.totalAmount].some((value) => round2(value) === roundedSearch);

        if (!amountMatches && normalizedSearch && normalizedSearch.length > 0 && !item.documentNumber.toLowerCase().includes(normalizedSearch.toLowerCase())) {
          const partyText = `${item.clientCode ?? ""} ${item.clientName ?? ""} ${item.warehouseName ?? ""} ${item.status}`.toLowerCase();

          if (!partyText.includes(normalizedSearch.toLowerCase())) {
            return false;
          }
        }
      }

      return true;
    });

  return {
    items,
    totals: {
      count: items.length,
      subtotal: round2(items.reduce((sum, item) => sum + item.subtotal, 0)),
      taxAmount: round2(items.reduce((sum, item) => sum + item.taxAmount, 0)),
      totalAmount: round2(items.reduce((sum, item) => sum + item.totalAmount, 0)),
    },
  };
}

export async function getBusinessDocumentById(id: string) {
  const document = await prisma.businessDocument.findUnique({
    where: { id },
    include: {
      client: true,
      supplier: true,
      warehouse: true,
      createdBy: { select: { fullName: true } },
      validatedBy: { select: { fullName: true } },
      lines: { include: { product: true } },
      outgoingLinks: {
        include: {
          sourceDocument: { select: { documentNumber: true, type: true } },
          targetDocument: { select: { documentNumber: true, type: true } },
        },
      },
      incomingLinks: {
        include: {
          sourceDocument: { select: { documentNumber: true, type: true } },
          targetDocument: { select: { documentNumber: true, type: true } },
        },
      },
    },
  });

  if (!document) {
    throw notFound("Document not found");
  }

  return mapBusinessDocument(document);
}

export async function createBusinessDocument(input: {
  type: BusinessDocumentType;
  issueDate: Date;
  dueDate?: Date | null;
  clientId?: string | null;
  supplierId?: string | null;
  warehouseId?: string | null;
  notes?: string | null;
  createdById?: string | null;
  lines: Array<{
    productId: string;
    description?: string | null;
    quantity: number;
    unitPrice: number;
    discountAmount: number;
    taxRate: number;
  }>;
}) {
  return prisma.$transaction(async (transaction) => {
    await ensureDocumentParties(transaction, input);
    ensureUniqueLineProducts(input.lines);
    await loadProductsMap(transaction, input.lines);
    const computedLines = computeLines(input.lines);
    const subtotal = round2(computedLines.reduce((sum, line) => sum + line.lineSubtotal, 0));
    const taxAmount = round2(computedLines.reduce((sum, line) => sum + line.lineTaxAmount, 0));
    const totalAmount = round2(subtotal + taxAmount);

    const document = await transaction.businessDocument.create({
      data: {
        documentNumber: await buildDocumentNumberTransaction(transaction, input.type, input.issueDate),
        domain: domainForType(input.type),
        type: input.type,
        issueDate: input.issueDate,
        dueDate: input.dueDate ?? null,
        clientId: input.clientId ?? null,
        supplierId: input.supplierId ?? null,
        warehouseId: input.warehouseId ?? null,
        createdById: input.createdById ?? null,
        notes: input.notes ?? null,
        subtotal,
        taxAmount,
        totalAmount,
        lines: {
          create: computedLines.map((line) => ({
            productId: line.productId,
            description: line.description ?? null,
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
        supplier: true,
        warehouse: true,
        createdBy: { select: { fullName: true } },
        validatedBy: { select: { fullName: true } },
        lines: { include: { product: true } },
        outgoingLinks: {
          include: {
            sourceDocument: { select: { documentNumber: true, type: true } },
            targetDocument: { select: { documentNumber: true, type: true } },
          },
        },
        incomingLinks: {
          include: {
            sourceDocument: { select: { documentNumber: true, type: true } },
            targetDocument: { select: { documentNumber: true, type: true } },
          },
        },
      },
    });

    return mapBusinessDocument(document);
  });
}

export async function updateBusinessDocument(
  id: string,
  input: Parameters<typeof createBusinessDocument>[0],
) {
  return prisma.$transaction(async (transaction) => {
    const exists = await lockBusinessDocumentRow(transaction, id);

    if (!exists) {
      throw notFound("Document not found");
    }

    const existing = await transaction.businessDocument.findUnique({
      where: { id },
    });

    if (!existing) {
      throw notFound("Document not found");
    }

    if (existing.status !== "DRAFT") {
      throw badRequest("Validated or cancelled documents cannot be edited");
    }

    await ensureDocumentParties(transaction, input);
    ensureUniqueLineProducts(input.lines);
    await loadProductsMap(transaction, input.lines);
    const computedLines = computeLines(input.lines);
    const subtotal = round2(computedLines.reduce((sum, line) => sum + line.lineSubtotal, 0));
    const taxAmount = round2(computedLines.reduce((sum, line) => sum + line.lineTaxAmount, 0));
    const totalAmount = round2(subtotal + taxAmount);

    await transaction.businessDocumentLine.deleteMany({
      where: { documentId: id },
    });

    const document = await transaction.businessDocument.update({
      where: { id },
      data: {
        domain: domainForType(input.type),
        type: input.type,
        issueDate: input.issueDate,
        dueDate: input.dueDate ?? null,
        clientId: input.clientId ?? null,
        supplierId: input.supplierId ?? null,
        warehouseId: input.warehouseId ?? null,
        notes: input.notes ?? null,
        subtotal,
        taxAmount,
        totalAmount,
        lines: {
          create: computedLines.map((line) => ({
            productId: line.productId,
            description: line.description ?? null,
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
        supplier: true,
        warehouse: true,
        createdBy: { select: { fullName: true } },
        validatedBy: { select: { fullName: true } },
        lines: { include: { product: true } },
        outgoingLinks: {
          include: {
            sourceDocument: { select: { documentNumber: true, type: true } },
            targetDocument: { select: { documentNumber: true, type: true } },
          },
        },
        incomingLinks: {
          include: {
            sourceDocument: { select: { documentNumber: true, type: true } },
            targetDocument: { select: { documentNumber: true, type: true } },
          },
        },
      },
    });

    return mapBusinessDocument(document);
  });
}

async function createAccountEntryForDocument(
  transaction: Prisma.TransactionClient,
  document: {
    id: string;
    type: BusinessDocumentType;
    documentNumber: string;
    clientId: string | null;
    supplierId: string | null;
    issueDate: Date;
    totalAmount: Prisma.Decimal;
  },
) {
  const totalAmount = decimalToNumber(document.totalAmount);

  if (document.type === "SALES_INVOICE") {
    await recordPartnerLedgerEntryTransaction(transaction, {
      partnerType: "CLIENT",
      partnerId: document.clientId!,
      documentId: document.id,
      entryDate: document.issueDate,
      description: `Validated sales invoice ${document.documentNumber}`,
      debitAmount: totalAmount,
      creditAmount: 0,
    });

    if (document.clientId) {
      await adjustPartnerBalanceTransaction(transaction, {
        partnerType: "CLIENT",
        partnerId: document.clientId,
        balanceDelta: totalAmount,
      });
    }
  }

  if (document.type === "CREDIT_NOTE") {
    await recordPartnerLedgerEntryTransaction(transaction, {
      partnerType: "CLIENT",
      partnerId: document.clientId!,
      documentId: document.id,
      entryDate: document.issueDate,
      description: `Validated credit note ${document.documentNumber}`,
      debitAmount: 0,
      creditAmount: totalAmount,
    });

    if (document.clientId) {
      await adjustPartnerBalanceTransaction(transaction, {
        partnerType: "CLIENT",
        partnerId: document.clientId,
        balanceDelta: -totalAmount,
      });
    }
  }

  if (document.type === "SUPPLIER_INVOICE") {
    await recordPartnerLedgerEntryTransaction(transaction, {
      partnerType: "SUPPLIER",
      partnerId: document.supplierId!,
      documentId: document.id,
      entryDate: document.issueDate,
      description: `Validated supplier invoice ${document.documentNumber}`,
      debitAmount: 0,
      creditAmount: totalAmount,
    });

    if (document.supplierId) {
      await adjustPartnerBalanceTransaction(transaction, {
        partnerType: "SUPPLIER",
        partnerId: document.supplierId,
        balanceDelta: totalAmount,
      });
    }
  }
}

async function updateSourceFulfillment(
  transaction: Prisma.TransactionClient,
  documentId: string,
  lines: Array<{ productId: string; quantity: Prisma.Decimal }>,
) {
  const incomingLinks = await transaction.businessDocumentLink.findMany({
    where: {
      targetDocumentId: documentId,
      linkType: "GENERATED_FROM",
    },
  });

  for (const link of incomingLinks) {
    for (const line of lines) {
      const sourceLine = await transaction.businessDocumentLine.findFirst({
        where: {
          documentId: link.sourceDocumentId,
          productId: line.productId,
        },
        orderBy: { id: "asc" },
      });

      if (sourceLine) {
        await transaction.businessDocumentLine.update({
          where: { id: sourceLine.id },
          data: {
            fulfilledQuantity: {
              increment: line.quantity,
            },
          },
        });
      }
    }
  }
}

export async function validateBusinessDocument(id: string, validatedById?: string | null, ctx?: AuditContext) {
  const result = await prisma.$transaction(async (transaction) => {
    const exists = await lockBusinessDocumentRow(transaction, id);

    if (!exists) {
      throw notFound("Document not found");
    }

    const document = await transaction.businessDocument.findUnique({
      where: { id },
      include: {
        lines: true,
        client: true,
        supplier: true,
      },
    });

    if (!document) {
      throw notFound("Document not found");
    }

    if (document.status === "VALIDATED") {
      const current = await transaction.businessDocument.findUnique({
        where: { id },
        include: {
          client: true,
          supplier: true,
          warehouse: true,
          createdBy: { select: { fullName: true } },
          validatedBy: { select: { fullName: true } },
          lines: { include: { product: true } },
          outgoingLinks: {
            include: {
              sourceDocument: { select: { documentNumber: true, type: true } },
              targetDocument: { select: { documentNumber: true, type: true } },
            },
          },
          incomingLinks: {
            include: {
              sourceDocument: { select: { documentNumber: true, type: true } },
              targetDocument: { select: { documentNumber: true, type: true } },
            },
          },
        },
      });

      if (!current) {
        throw notFound("Document not found");
      }

      return mapBusinessDocument(current);
    }

    if (document.status !== "DRAFT") {
      throw badRequest("Only draft documents can be validated");
    }

    if (document.lines.length === 0) {
      throw badRequest("Document must have at least one line");
    }

    const stockType = stockImpactType(document.type);

    if (stockType) {
      if (!document.warehouseId) {
        throw badRequest("Warehouse is required for stock-impact documents");
      }

      for (const line of document.lines) {
        await applyStockDeltaTransaction(transaction, {
          productId: line.productId,
          warehouseId: document.warehouseId,
          quantityDelta: stockType === "SALE_OUT" ? -decimalToNumber(line.quantity) : decimalToNumber(line.quantity),
          type: stockType,
          notes: `${document.type} ${document.documentNumber}`,
          referenceType: "BUSINESS_DOCUMENT",
          referenceId: document.id,
          createdById: validatedById ?? null,
        });
      }
    }

    if (["SALES_INVOICE", "SUPPLIER_INVOICE", "CREDIT_NOTE"].includes(document.type)) {
      await createAccountEntryForDocument(transaction, document);
    }

    await updateSourceFulfillment(transaction, document.id, document.lines);

    const updated = await transaction.businessDocument.update({
      where: { id },
      data: {
        status: "VALIDATED",
        validatedAt: new Date(),
        validatedById: validatedById ?? null,
        stockImpactPostedAt: stockType ? new Date() : null,
        accountImpactPostedAt: ["SALES_INVOICE", "SUPPLIER_INVOICE", "CREDIT_NOTE"].includes(document.type) ? new Date() : null,
      },
      include: {
        client: true,
        supplier: true,
        warehouse: true,
        createdBy: { select: { fullName: true } },
        validatedBy: { select: { fullName: true } },
        lines: { include: { product: true } },
        outgoingLinks: {
          include: {
            sourceDocument: { select: { documentNumber: true, type: true } },
            targetDocument: { select: { documentNumber: true, type: true } },
          },
        },
        incomingLinks: {
          include: {
            sourceDocument: { select: { documentNumber: true, type: true } },
            targetDocument: { select: { documentNumber: true, type: true } },
          },
        },
      },
    });

    return mapBusinessDocument(updated);
  });

  if (ctx) {
    await recordAuditLog(ctx, {
      action: "DOCUMENT_VALIDATED",
      entityType: "BusinessDocument",
      entityId: id,
      entityLabel: `${result.type} ${result.documentNumber}`,
      oldValues: { status: "DRAFT" },
      newValues: { status: "VALIDATED", totalAmount: result.totalAmount },
      details: `Validation document : ${result.type} ${result.documentNumber} (${result.totalAmount.toFixed(3)} DT)`,
    });
  }

  if (["SALES_INVOICE", "CREDIT_NOTE"].includes(result.type)) {
    // Non-blocking e-invoicing generation & TTN El Fatoora queueing (Tunisia 2026 Article 53)
    new EInvoicingService(prisma)
      .generateAndQueueEInvoice(id)
      .catch((err) => {
        console.warn(`[E-INVOICING] Non-blocking queue warning for document ${id}:`, err?.message || err);
      });
  }

  return result;
}

export async function cancelBusinessDocument(id: string, ctx?: AuditContext) {
  const existing = await prisma.businessDocument.findUnique({ where: { id } });

  if (!existing) {
    throw notFound("Document not found");
  }

  if (existing.status !== "DRAFT") {
    throw badRequest("Only draft documents can be cancelled directly");
  }

  const cancelled = await prisma.businessDocument.update({
    where: { id },
    data: {
      status: "CANCELLED",
    },
  });

  if (ctx) {
    await recordAuditLog(ctx, {
      action: "DOCUMENT_CANCELLED",
      entityType: "BusinessDocument",
      entityId: id,
      entityLabel: `${existing.type} ${existing.documentNumber}`,
      oldValues: { status: existing.status },
      newValues: { status: "CANCELLED" },
      details: `Annulation document : ${existing.type} ${existing.documentNumber}`,
    });
  }

  return cancelled;
}

export async function deleteBusinessDocument(id: string) {
  return prisma.$transaction(async (transaction) => {
    const existing = await transaction.businessDocument.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            outgoingLinks: true,
            incomingLinks: true,
            accountEntries: true,
          },
        },
      },
    });

    if (!existing) {
      throw notFound("Document not found");
    }

    if (existing.status !== "DRAFT") {
      throw badRequest("Only draft documents can be deleted");
    }

    if (existing._count.outgoingLinks > 0 || existing._count.incomingLinks > 0 || existing._count.accountEntries > 0) {
      throw badRequest("Linked draft documents cannot be deleted");
    }

    await transaction.businessDocument.delete({
      where: { id },
    });
  });
}

export async function generateBusinessDocument(
  sourceDocumentId: string,
  targetType: BusinessDocumentType,
  createdById?: string | null,
) {
  return prisma.$transaction(async (transaction) => {
    const exists = await lockBusinessDocumentRow(transaction, sourceDocumentId);

    if (!exists) {
      throw notFound("Source document not found");
    }

    const source = await transaction.businessDocument.findUnique({
      where: { id: sourceDocumentId },
      include: {
        lines: true,
      },
    });

    if (!source) {
      throw notFound("Source document not found");
    }

    if (!allowedTargets(source.type).includes(targetType)) {
      throw badRequest(`Cannot generate ${targetType} from ${source.type}`);
    }

    const existingLink = await transaction.businessDocumentLink.findFirst({
      where: {
        sourceDocumentId,
        linkType: "GENERATED_FROM",
        targetDocument: {
          type: targetType,
        },
      },
      select: {
        targetDocumentId: true,
      },
    });

    if (existingLink?.targetDocumentId) {
      const existingDocument = await transaction.businessDocument.findUnique({
        where: { id: existingLink.targetDocumentId },
        include: {
          client: true,
          supplier: true,
          warehouse: true,
          createdBy: { select: { fullName: true } },
          validatedBy: { select: { fullName: true } },
          lines: { include: { product: true } },
          outgoingLinks: {
            include: {
              sourceDocument: { select: { documentNumber: true, type: true } },
              targetDocument: { select: { documentNumber: true, type: true } },
            },
          },
          incomingLinks: {
            include: {
              sourceDocument: { select: { documentNumber: true, type: true } },
              targetDocument: { select: { documentNumber: true, type: true } },
            },
          },
        },
      });

      if (!existingDocument) {
        throw notFound("Generated document not found");
      }

      return mapBusinessDocument(existingDocument);
    }

    const document = await transaction.businessDocument.create({
      data: {
        documentNumber: await buildDocumentNumberTransaction(transaction, targetType, new Date()),
        domain: domainForType(targetType),
        type: targetType,
        status: "DRAFT",
        issueDate: new Date(),
        dueDate: source.dueDate,
        clientId: source.clientId,
        supplierId: source.supplierId,
        warehouseId: source.warehouseId,
        createdById: createdById ?? null,
        notes: source.notes,
        subtotal: source.subtotal,
        taxAmount: source.taxAmount,
        totalAmount: source.totalAmount,
        lines: {
          create: source.lines.map((line) => ({
            productId: line.productId,
            description: line.description,
            quantity: line.quantity,
            unitPrice: line.unitPrice,
            discountAmount: line.discountAmount,
            taxRate: line.taxRate,
            lineSubtotal: line.lineSubtotal,
            lineTaxAmount: line.lineTaxAmount,
            lineTotal: line.lineTotal,
          })),
        },
        incomingLinks: {
          create: {
            sourceDocumentId: source.id,
            linkType: "GENERATED_FROM",
          },
        },
      },
      include: {
        client: true,
        supplier: true,
        warehouse: true,
        createdBy: { select: { fullName: true } },
        validatedBy: { select: { fullName: true } },
        lines: { include: { product: true } },
        outgoingLinks: {
          include: {
            sourceDocument: { select: { documentNumber: true, type: true } },
            targetDocument: { select: { documentNumber: true, type: true } },
          },
        },
        incomingLinks: {
          include: {
            sourceDocument: { select: { documentNumber: true, type: true } },
            targetDocument: { select: { documentNumber: true, type: true } },
          },
        },
      },
    });

    return mapBusinessDocument(document);
  });
}

export async function listAccountLedgerEntries(filters: { clientId?: string; supplierId?: string }) {
  const entries = await prisma.accountLedgerEntry.findMany({
    where: {
      clientId: filters.clientId,
      supplierId: filters.supplierId,
    },
    include: {
      client: true,
      supplier: true,
      document: true,
      payment: true,
    },
    orderBy: [{ entryDate: "desc" }, { createdAt: "desc" }],
  });

  return entries.map((entry) => ({
    id: entry.id,
    partnerType: entry.partnerType,
    clientId: entry.clientId,
    clientName: entry.client?.companyName ?? null,
    supplierId: entry.supplierId,
    supplierName: entry.supplier?.companyName ?? null,
    documentId: entry.documentId,
    documentNumber: entry.document?.documentNumber ?? null,
    paymentId: entry.paymentId,
    paymentNumber: entry.payment?.paymentNumber ?? null,
    entryDate: entry.entryDate.toISOString(),
    description: entry.description,
    debitAmount: decimalToNumber(entry.debitAmount),
    creditAmount: decimalToNumber(entry.creditAmount),
    createdAt: entry.createdAt.toISOString(),
  }));
}
