import { z } from "zod";

const optionalText = z.string().trim().max(400).optional().nullable();

const documentLineSchema = z.object({
  productId: z.string().trim().min(1),
  description: optionalText,
  quantity: z.coerce.number().positive(),
  unitPrice: z.coerce.number().min(0).default(0),
  discountAmount: z.coerce.number().min(0).default(0),
  taxRate: z.coerce.number().min(0).max(100).default(0),
});

export const businessDocumentListQuerySchema = z.object({
  search: z.string().trim().optional(),
  domain: z.enum(["SALES", "PURCHASE"]).optional(),
  type: z.enum([
    "QUOTATION",
    "CLIENT_ORDER",
    "DELIVERY_NOTE",
    "SALES_INVOICE",
    "PROFORMA_INVOICE",
    "CREDIT_NOTE",
    "SUPPLIER_ORDER",
    "GOODS_RECEIPT",
    "SUPPLIER_INVOICE",
  ]).optional(),
  status: z.enum(["DRAFT", "VALIDATED", "CANCELLED"]).optional(),
  clientId: z.string().trim().optional(),
  supplierId: z.string().trim().optional(),
  warehouseId: z.string().trim().optional(),
});

export const deliveryNoteRegistryQuerySchema = z.object({
  search: z.string().trim().optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional(),
  settlementStatus: z.enum(["UNPAID", "PARTIAL", "PAID"]).optional(),
});

export const businessDocumentInputSchema = z.object({
  type: z.enum([
    "QUOTATION",
    "CLIENT_ORDER",
    "DELIVERY_NOTE",
    "SALES_INVOICE",
    "PROFORMA_INVOICE",
    "CREDIT_NOTE",
    "SUPPLIER_ORDER",
    "GOODS_RECEIPT",
    "SUPPLIER_INVOICE",
  ]),
  issueDate: z.coerce.date(),
  dueDate: z.coerce.date().optional().nullable(),
  clientId: z.string().trim().optional().nullable(),
  supplierId: z.string().trim().optional().nullable(),
  warehouseId: z.string().trim().optional().nullable(),
  notes: optionalText,
  lines: z.array(documentLineSchema).min(1),
});

export const generateDocumentSchema = z.object({
  targetType: z.enum([
    "CLIENT_ORDER",
    "DELIVERY_NOTE",
    "SALES_INVOICE",
    "PROFORMA_INVOICE",
    "CREDIT_NOTE",
    "GOODS_RECEIPT",
    "SUPPLIER_INVOICE",
  ]),
});

export const accountLedgerQuerySchema = z.object({
  clientId: z.string().trim().optional(),
  supplierId: z.string().trim().optional(),
});
