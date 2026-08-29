import { badRequest } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import { decimalToNumber } from "../../lib/serialize.js";

async function ensureSettings() {
  const [companyProfile, fiscalSettings] = await Promise.all([
    prisma.companyProfile.upsert({
      where: { id: "default" },
      update: {},
      create: {
        id: "default",
        companyName: "Grossiste Papeterie Tunisie",
        country: "Tunisie",
      },
      include: { defaultWarehouse: true },
    }),
    prisma.fiscalSettings.upsert({
      where: { id: "default" },
      update: {},
      create: {
        id: "default",
      },
    }),
  ]);

  return { companyProfile, fiscalSettings };
}

function mapCompanyProfile(companyProfile: Awaited<ReturnType<typeof ensureSettings>>["companyProfile"]) {
  return {
    id: companyProfile.id,
    companyName: companyProfile.companyName,
    tradeName: companyProfile.tradeName,
    addressLine1: companyProfile.addressLine1,
    addressLine2: companyProfile.addressLine2,
    city: companyProfile.city,
    region: companyProfile.region,
    postalCode: companyProfile.postalCode,
    country: companyProfile.country,
    phone: companyProfile.phone,
    email: companyProfile.email,
    website: companyProfile.website,
    taxRegistration: companyProfile.taxRegistration,
    registerNumber: companyProfile.registerNumber,
    defaultWarehouseId: companyProfile.defaultWarehouseId,
    defaultWarehouseName: companyProfile.defaultWarehouse?.name ?? null,
    updatedAt: companyProfile.updatedAt.toISOString(),
  };
}

function mapFiscalSettings(fiscalSettings: Awaited<ReturnType<typeof ensureSettings>>["fiscalSettings"]) {
  return {
    id: fiscalSettings.id,
    currencyCode: fiscalSettings.currencyCode,
    currencySymbol: fiscalSettings.currencySymbol || "DT",
    activeLanguage: fiscalSettings.activeLanguage || "fr",
    localeCode: fiscalSettings.localeCode,
    defaultVatRate: decimalToNumber(fiscalSettings.defaultVatRate),
    reducedVatRate: decimalToNumber(fiscalSettings.reducedVatRate),
    superReducedVatRate: decimalToNumber(fiscalSettings.superReducedVatRate),
    fodecEnabled: fiscalSettings.fodecEnabled,
    fodecRate: decimalToNumber(fiscalSettings.fodecRate),
    stampDutyEnabled: fiscalSettings.stampDutyEnabled,
    stampDutyAmount: decimalToNumber(fiscalSettings.stampDutyAmount),
    quotationValidityDays: fiscalSettings.quotationValidityDays,
    paymentTermsDays: fiscalSettings.paymentTermsDays,
    invoicePrefix: fiscalSettings.invoicePrefix,
    deliveryPrefix: fiscalSettings.deliveryPrefix,
    supplierInvoicePrefix: fiscalSettings.supplierInvoicePrefix,
    quotationPrefix: fiscalSettings.quotationPrefix,
    purchaseOrderPrefix: fiscalSettings.purchaseOrderPrefix,
    clientOrderPrefix: fiscalSettings.clientOrderPrefix,
    updatedAt: fiscalSettings.updatedAt.toISOString(),
  };
}

export async function getCompanyProfile() {
  const { companyProfile } = await ensureSettings();
  return mapCompanyProfile(companyProfile);
}

export async function getFiscalSettings() {
  const { fiscalSettings } = await ensureSettings();
  return mapFiscalSettings(fiscalSettings);
}

export async function updateCompanyProfile(input: {
  companyName: string;
  tradeName?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  region?: string | null;
  postalCode?: string | null;
  country: string;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  taxRegistration?: string | null;
  registerNumber?: string | null;
  defaultWarehouseId?: string | null;
}) {
  if (input.defaultWarehouseId) {
    const warehouse = await prisma.warehouse.findUnique({ where: { id: input.defaultWarehouseId } });

    if (!warehouse) {
      throw badRequest("Selected default warehouse does not exist");
    }
  }

  const companyProfile = await prisma.companyProfile.upsert({
    where: { id: "default" },
    update: {
      companyName: input.companyName,
      tradeName: input.tradeName || null,
      addressLine1: input.addressLine1 || null,
      addressLine2: input.addressLine2 || null,
      city: input.city || null,
      region: input.region || null,
      postalCode: input.postalCode || null,
      country: input.country,
      phone: input.phone || null,
      email: input.email || null,
      website: input.website || null,
      taxRegistration: input.taxRegistration || null,
      registerNumber: input.registerNumber || null,
      defaultWarehouseId: input.defaultWarehouseId || null,
    },
    create: {
      id: "default",
      companyName: input.companyName,
      tradeName: input.tradeName || null,
      addressLine1: input.addressLine1 || null,
      addressLine2: input.addressLine2 || null,
      city: input.city || null,
      region: input.region || null,
      postalCode: input.postalCode || null,
      country: input.country,
      phone: input.phone || null,
      email: input.email || null,
      website: input.website || null,
      taxRegistration: input.taxRegistration || null,
      registerNumber: input.registerNumber || null,
      defaultWarehouseId: input.defaultWarehouseId || null,
    },
    include: { defaultWarehouse: true },
  });

  return mapCompanyProfile(companyProfile);
}

export async function updateFiscalSettings(input: {
  currencyCode: string;
  currencySymbol?: string;
  activeLanguage?: string;
  localeCode: string;
  defaultVatRate: number;
  reducedVatRate: number;
  superReducedVatRate: number;
  fodecEnabled: boolean;
  fodecRate: number;
  stampDutyEnabled: boolean;
  stampDutyAmount: number;
  quotationValidityDays: number;
  paymentTermsDays: number;
  invoicePrefix: string;
  deliveryPrefix: string;
  supplierInvoicePrefix: string;
  quotationPrefix: string;
  purchaseOrderPrefix: string;
  clientOrderPrefix: string;
}) {
  const fiscalSettings = await prisma.fiscalSettings.upsert({
    where: { id: "default" },
    update: {
      ...input,
      currencySymbol: input.currencySymbol ?? "DT",
      activeLanguage: input.activeLanguage ?? "fr",
    },
    create: {
      id: "default",
      ...input,
      currencySymbol: input.currencySymbol ?? "DT",
      activeLanguage: input.activeLanguage ?? "fr",
    },
  });

  return mapFiscalSettings(fiscalSettings);
}
