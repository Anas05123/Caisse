import { z } from "zod";

const optionalText = z.string().trim().max(400).optional().nullable();

const invoiceLineSchema = z.object({
  productId: z.string().trim().min(1),
  quantity: z.coerce.number().positive(),
  unitPrice: z.coerce.number().min(0),
  discountAmount: z.coerce.number().min(0).default(0),
  taxRate: z.coerce.number().min(0).max(100).default(0),
});

export const commerceListQuerySchema = z.object({
  search: z.string().trim().optional(),
  clientId: z.string().trim().optional(),
  supplierId: z.string().trim().optional(),
  warehouseId: z.string().trim().optional(),
  status: z.enum(["DRAFT", "POSTED", "CANCELLED"]).optional(),
  paymentStatus: z.enum(["UNPAID", "PARTIAL", "PAID"]).optional(),
  direction: z.enum(["INBOUND", "OUTBOUND"]).optional(),
});

export const purchaseInvoiceCreateSchema = z.object({
  supplierId: z.string().trim().min(1),
  warehouseId: z.string().trim().min(1),
  issueDate: z.coerce.date(),
  dueDate: z.coerce.date().optional().nullable(),
  status: z.enum(["DRAFT", "POSTED", "CANCELLED"]).default("POSTED"),
  notes: optionalText,
  items: z.array(invoiceLineSchema).min(1),
});

export const salesInvoiceCreateSchema = z.object({
  clientId: z.string().trim().min(1),
  warehouseId: z.string().trim().min(1),
  issueDate: z.coerce.date(),
  dueDate: z.coerce.date().optional().nullable(),
  status: z.enum(["DRAFT", "POSTED", "CANCELLED"]).default("POSTED"),
  deliveryStatus: z.enum(["PENDING", "PARTIAL", "DELIVERED"]).default("DELIVERED"),
  notes: optionalText,
  items: z.array(invoiceLineSchema).min(1),
});

export const paymentCreateSchema = z.object({
  direction: z.enum(["INBOUND", "OUTBOUND"]),
  paymentMethodId: z.string().trim().min(1),
  clientId: z.string().trim().optional().nullable(),
  supplierId: z.string().trim().optional().nullable(),
  salesInvoiceId: z.string().trim().optional().nullable(),
  purchaseInvoiceId: z.string().trim().optional().nullable(),
  paymentDate: z.coerce.date(),
  amount: z.coerce.number().positive(),
  notes: optionalText,
});
