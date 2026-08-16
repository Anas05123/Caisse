import { z } from "zod";

const codeField = z.string().trim().min(2).max(32).transform((value) => value.toUpperCase());
const optionalText = z.string().trim().max(400).optional().nullable();

export const inventoryListQuerySchema = z.object({
  search: z.string().trim().optional(),
  warehouseId: z.string().trim().optional(),
  productId: z.string().trim().optional(),
  lowStock: z
    .union([z.literal("true"), z.literal("false")])
    .optional()
    .transform((value) => value === "true"),
});

export const productInputSchema = z.object({
  code: codeField,
  barcode: z.string().trim().max(120).optional().nullable(),
  name: z.string().trim().min(2).max(160),
  description: optionalText,
  categoryId: z.string().trim().min(1),
  unitLabel: z.string().trim().min(1).max(40),
  packagingFormat: optionalText,
  purchasePrice: z.coerce.number().min(0),
  wholesalePrice: z.coerce.number().min(0),
  retailPrice: z.coerce.number().min(0).optional().nullable(),
  reorderPoint: z.coerce.number().min(0),
  taxRate: z.coerce.number().min(0).max(100),
  isActive: z.boolean().default(true),
});

export const stockAdjustmentSchema = z.object({
  productId: z.string().trim().min(1),
  warehouseId: z.string().trim().min(1),
  quantityDelta: z.coerce.number(),
  type: z.enum([
    "OPENING_BALANCE",
    "ADJUSTMENT_IN",
    "ADJUSTMENT_OUT",
    "RETURN_IN",
    "RETURN_OUT",
  ]),
  notes: optionalText,
  referenceType: optionalText,
  referenceId: optionalText,
  createdById: z.string().trim().optional().nullable(),
});

export const stockMovementLineSchema = z.object({
  productId: z.string().trim().min(1),
  warehouseId: z.string().trim().optional(),
  quantity: z.coerce.number().min(0.001),
  notes: optionalText,
  unitPrice: z.coerce.number().optional(),
});

export const stockMovementBatchSchema = z.object({
  movementType: z.enum([
    "OPENING_BALANCE",
    "PURCHASE_IN",
    "SALE_OUT",
    "RETURN_IN",
    "RETURN_OUT",
    "TRANSFER_IN",
    "TRANSFER_OUT",
    "ADJUSTMENT_IN",
    "ADJUSTMENT_OUT",
  ]),
  defaultWarehouseId: z.string().trim().min(1),
  referenceNumber: optionalText,
  referenceType: optionalText,
  referenceId: optionalText,
  notes: optionalText,
  movementDate: z.string().trim().optional(),
  lines: z.array(stockMovementLineSchema).min(1),
});

export const stockTransferLineSchema = z.object({
  productId: z.string().trim().min(1),
  quantity: z.coerce.number().min(0.001),
  notes: optionalText,
});

export const stockTransferSchema = z.object({
  sourceWarehouseId: z.string().trim().min(1),
  destinationWarehouseId: z.string().trim().min(1),
  transferNumber: optionalText,
  notes: optionalText,
  transferDate: z.string().trim().optional(),
  lines: z.array(stockTransferLineSchema).min(1),
});

export const stockInventoryLineSchema = z.object({
  productId: z.string().trim().min(1),
  warehouseId: z.string().trim().min(1),
  countedQuantity: z.coerce.number().min(0),
  systemQuantity: z.coerce.number(),
  reason: optionalText,
});

export const stockInventorySessionSchema = z.object({
  warehouseId: z.string().trim().min(1),
  sessionNumber: optionalText,
  notes: optionalText,
  sessionDate: z.string().trim().optional(),
  lines: z.array(stockInventoryLineSchema).min(1),
});

export const productImportRowSchema = z.object({
  code: codeField,
  barcode: z.string().trim().max(120).optional().nullable(),
  name: z.string().trim().min(1).max(160),
  categoryCode: z.string().trim().min(1).max(64),
  categoryName: z.string().trim().min(1).max(160),
  purchasePrice: z.coerce.number().min(0),
  wholesalePrice: z.coerce.number().min(0),
  retailPrice: z.coerce.number().min(0).optional().nullable(),
  taxRate: z.coerce.number().min(0).max(100).default(0),
  reorderPoint: z.coerce.number().min(0).default(0),
  unitLabel: z.string().trim().min(1).max(40).default("pcs"),
  packagingFormat: optionalText,
});

export const productImportSchema = z.object({
  rows: z.array(productImportRowSchema).min(1),
});

