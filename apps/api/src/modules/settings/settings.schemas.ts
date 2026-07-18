import { z } from "zod";

const optionalText = z.string().trim().max(240).optional().nullable();

export const companyProfileInputSchema = z.object({
  companyName: z.string().trim().min(2).max(160),
  tradeName: optionalText,
  addressLine1: optionalText,
  addressLine2: optionalText,
  city: optionalText,
  region: optionalText,
  postalCode: optionalText,
  country: z.string().trim().min(2).max(80),
  phone: optionalText,
  email: z.string().trim().email().optional().nullable().or(z.literal("")),
  website: optionalText,
  taxRegistration: optionalText,
  registerNumber: optionalText,
  defaultWarehouseId: z.string().trim().optional().nullable(),
});

export const fiscalSettingsInputSchema = z.object({
  currencyCode: z.string().trim().min(3).max(3).transform((value) => value.toUpperCase()),
  localeCode: z.string().trim().min(2).max(10),
  defaultVatRate: z.coerce.number().min(0).max(100),
  reducedVatRate: z.coerce.number().min(0).max(100),
  superReducedVatRate: z.coerce.number().min(0).max(100),
  fodecEnabled: z.boolean(),
  fodecRate: z.coerce.number().min(0).max(100),
  stampDutyEnabled: z.boolean(),
  stampDutyAmount: z.coerce.number().min(0).max(1000),
  quotationValidityDays: z.coerce.number().int().min(1).max(365),
  paymentTermsDays: z.coerce.number().int().min(0).max(365),
  invoicePrefix: z.string().trim().min(1).max(16),
  deliveryPrefix: z.string().trim().min(1).max(16),
  supplierInvoicePrefix: z.string().trim().min(1).max(16),
  quotationPrefix: z.string().trim().min(1).max(16),
  purchaseOrderPrefix: z.string().trim().min(1).max(16),
  clientOrderPrefix: z.string().trim().min(1).max(16),
});
