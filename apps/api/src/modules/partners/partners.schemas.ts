import { z } from "zod";

const codeField = z.string().trim().max(32).transform((value) => value.toUpperCase());
const optionalText = z.string().trim().max(400).optional().nullable();

const clientAddressSchema = z.object({
  id: z.string().trim().optional(),
  label: optionalText,
  addressLine1: z.string().trim().min(1).max(200),
  addressLine2: optionalText,
  city: optionalText,
  country: optionalText,
  phone: optionalText,
  email: z.union([z.string().trim().email(), z.literal(""), z.null()]).optional(),
  isPrimary: z.boolean().default(false),
});

const clientContactSchema = z.object({
  id: z.string().trim().optional(),
  fullName: z.string().trim().min(1).max(120),
  roleLabel: optionalText,
  phone: optionalText,
  email: z.union([z.string().trim().email(), z.literal(""), z.null()]).optional(),
  notes: optionalText,
});

export const partnerListQuerySchema = z.object({
  search: z.string().trim().optional(),
});

export const clientInputSchema = z.object({
  code: codeField.optional().nullable(),
  companyName: z.string().trim().min(2).max(160),
  contactPerson: optionalText,
  familyLabel: optionalText,
  zoneLabel: optionalText,
  priceCategoryLabel: optionalText,
  phone: optionalText,
  fax: optionalText,
  email: z.union([z.string().trim().email(), z.literal(""), z.null()]).optional(),
  website: optionalText,
  address: optionalText,
  city: optionalText,
  region: optionalText,
  taxRegistration: optionalText,
  creditLimit: z.coerce.number().min(0),
  currentBalance: z.coerce.number().default(0),
  paymentTerms: optionalText,
  notes: optionalText,
  isActive: z.boolean().default(true),
  isBlocked: z.boolean().default(false),
  paymentDueDays: z.coerce.number().int().min(0).default(0),
  deliveryDueDays: z.coerce.number().int().min(0).default(0),
  extraDiscountRate: z.coerce.number().min(0).default(0),
  openingBalance: z.coerce.number().default(0),
  withholdingRate: z.coerce.number().min(0).default(0),
  taxLabel: optionalText,
  stampFiscalEnabled: z.boolean().default(false),
  vatExempt: z.boolean().default(false),
  vatLiabilityStatus: z.enum(["ASSUJETTI", "NON_ASSUJETTI", "EXONERE"]).default("ASSUJETTI"),
  exemptionNumber: optionalText,
  exemptionValidUntil: z.coerce.date().optional().nullable(),
  allowTemporaryGlobalPrice: z.boolean().default(false),
  comment: optionalText,
  logoUrl: optionalText,
  addresses: z.array(clientAddressSchema).default([]),
  contacts: z.array(clientContactSchema).default([]),
});

export const supplierInputSchema = z.object({
  code: codeField,
  companyName: z.string().trim().min(2).max(160),
  contactPerson: optionalText,
  phone: optionalText,
  email: z.union([z.string().trim().email(), z.literal(""), z.null()]).optional(),
  address: optionalText,
  city: optionalText,
  region: optionalText,
  taxRegistration: optionalText,
  paymentTerms: optionalText,
  currentBalance: z.coerce.number().default(0),
  notes: optionalText,
  isActive: z.boolean().default(true),
});
