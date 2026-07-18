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
