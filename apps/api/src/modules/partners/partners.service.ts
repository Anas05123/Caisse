import { Prisma, type VatLiabilityStatus } from "@prisma/client";

import { badRequest, notFound } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import { decimalToNumber, toIsoString } from "../../lib/serialize.js";

function contains(search?: string) {
  return search ? { contains: search, mode: "insensitive" as const } : undefined;
}

export function mapClient(client: {
  id: string;
  code: string;
  companyName: string;
  contactPerson: string | null;
  familyLabel: string | null;
  zoneLabel: string | null;
  priceCategoryLabel: string | null;
  phone: string | null;
  fax: string | null;
  email: string | null;
  website: string | null;
  address: string | null;
  city: string | null;
  region: string | null;
  taxRegistration: string | null;
  creditLimit: Prisma.Decimal;
  currentBalance: Prisma.Decimal;
  paymentTerms: string | null;
  notes: string | null;
  isActive: boolean;
  isBlocked: boolean;
  paymentDueDays: number;
  deliveryDueDays: number;
  extraDiscountRate: Prisma.Decimal;
  openingBalance: Prisma.Decimal;
  withholdingRate: Prisma.Decimal;
  taxLabel: string | null;
  stampFiscalEnabled: boolean;
  vatExempt: boolean;
  vatLiabilityStatus: VatLiabilityStatus;
  exemptionNumber: string | null;
  exemptionValidUntil: Date | null;
  allowTemporaryGlobalPrice: boolean;
  comment: string | null;
  logoUrl: string | null;
  createdAt: Date;
  addresses: Array<{
    id: string;
    label: string | null;
    addressLine1: string;
    addressLine2: string | null;
    city: string | null;
    country: string | null;
    phone: string | null;
    email: string | null;
    isPrimary: boolean;
  }>;
  contacts: Array<{
    id: string;
    fullName: string;
    roleLabel: string | null;
    phone: string | null;
    email: string | null;
    notes: string | null;
  }>;
}) {
  return {
    id: client.id,
    code: client.code,
    companyName: client.companyName,
    contactPerson: client.contactPerson,
    familyLabel: client.familyLabel,
    zoneLabel: client.zoneLabel,
    priceCategoryLabel: client.priceCategoryLabel,
    phone: client.phone,
    fax: client.fax,
    email: client.email,
    website: client.website,
    address: client.address,
    city: client.city,
    region: client.region,
    taxRegistration: client.taxRegistration,
    creditLimit: decimalToNumber(client.creditLimit),
    currentBalance: decimalToNumber(client.currentBalance),
    paymentTerms: client.paymentTerms,
    notes: client.notes,
    isActive: client.isActive,
    isBlocked: client.isBlocked,
    paymentDueDays: client.paymentDueDays,
    deliveryDueDays: client.deliveryDueDays,
    extraDiscountRate: decimalToNumber(client.extraDiscountRate),
    openingBalance: decimalToNumber(client.openingBalance),
    withholdingRate: decimalToNumber(client.withholdingRate),
    taxLabel: client.taxLabel,
    stampFiscalEnabled: client.stampFiscalEnabled,
    vatExempt: client.vatExempt,
    vatLiabilityStatus: client.vatLiabilityStatus,
    exemptionNumber: client.exemptionNumber,
    exemptionValidUntil: toIsoString(client.exemptionValidUntil),
    allowTemporaryGlobalPrice: client.allowTemporaryGlobalPrice,
    comment: client.comment,
    logoUrl: client.logoUrl,
    addresses: client.addresses.map((item) => ({
      id: item.id,
      label: item.label,
      addressLine1: item.addressLine1,
      addressLine2: item.addressLine2,
      city: item.city,
      country: item.country,
      phone: item.phone,
      email: item.email,
      isPrimary: item.isPrimary,
    })),
    contacts: client.contacts.map((item) => ({
      id: item.id,
      fullName: item.fullName,
      roleLabel: item.roleLabel,
      phone: item.phone,
      email: item.email,
      notes: item.notes,
    })),
    createdAt: client.createdAt.toISOString(),
  };
}

async function nextClientCodeTransaction(transaction: Prisma.TransactionClient) {
  await transaction.$executeRaw`
    SELECT pg_advisory_xact_lock(hashtext('client-code-sequence'))
  `;

  const numericRows = await transaction.$queryRaw<Array<{ code: string }>>`
    SELECT "code"
    FROM "Client"
    WHERE "code" ~ '^[0-9]+$'
      AND CAST("code" AS BIGINT) >= 41100000
    ORDER BY CAST("code" AS BIGINT) DESC
    LIMIT 1
  `;

  const currentValue = numericRows[0]?.code ? Number.parseInt(numericRows[0].code, 10) : 41099999;
  const nextValue = Number.isFinite(currentValue) ? currentValue + 1 : 41100000;
  return String(nextValue);
}

export async function getNextClientCode() {
  return {
    code: await nextClientCodeTransaction(prisma),
  };
}

export async function listClients(search?: string) {
  const clients = await prisma.client.findMany({
    where: search
      ? {
          OR: [
            { code: contains(search) },
            { companyName: contains(search) },
            { contactPerson: contains(search) },
            { familyLabel: contains(search) },
            { zoneLabel: contains(search) },
            { phone: contains(search) },
            { city: contains(search) },
          ],
        }
      : undefined,
    include: {
      addresses: {
        orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
      },
      contacts: {
        orderBy: { createdAt: "asc" },
      },
    },
    orderBy: [{ isActive: "desc" }, { companyName: "asc" }],
  });

  return clients.map(mapClient);
}

type ClientInput = {
  code?: string | null;
  companyName: string;
  contactPerson?: string | null;
  familyLabel?: string | null;
  zoneLabel?: string | null;
  priceCategoryLabel?: string | null;
  phone?: string | null;
  fax?: string | null;
  email?: string | null;
  website?: string | null;
  address?: string | null;
  city?: string | null;
  region?: string | null;
  taxRegistration?: string | null;
  creditLimit: number;
  currentBalance: number;
  paymentTerms?: string | null;
  notes?: string | null;
  isActive: boolean;
  isBlocked: boolean;
  paymentDueDays: number;
  deliveryDueDays: number;
  extraDiscountRate: number;
  openingBalance: number;
  withholdingRate: number;
  taxLabel?: string | null;
  stampFiscalEnabled: boolean;
  vatExempt: boolean;
  vatLiabilityStatus: VatLiabilityStatus;
  exemptionNumber?: string | null;
  exemptionValidUntil?: Date | null;
  allowTemporaryGlobalPrice: boolean;
  comment?: string | null;
  logoUrl?: string | null;
  addresses: Array<{
    label?: string | null;
    addressLine1: string;
    addressLine2?: string | null;
    city?: string | null;
    country?: string | null;
    phone?: string | null;
    email?: string | null;
    isPrimary: boolean;
  }>;
  contacts: Array<{
    fullName: string;
    roleLabel?: string | null;
    phone?: string | null;
    email?: string | null;
    notes?: string | null;
  }>;
};

function sanitizeClientAddresses(addresses: ClientInput["addresses"]) {
  return addresses.map((item, index) => ({
    label: item.label ?? null,
    addressLine1: item.addressLine1,
    addressLine2: item.addressLine2 ?? null,
    city: item.city ?? null,
    country: item.country ?? "Tunisie",
    phone: item.phone ?? null,
    email: item.email ?? null,
    isPrimary: index === 0 ? true : item.isPrimary,
  }));
}

function sanitizeClientContacts(contacts: ClientInput["contacts"]) {
  return contacts.map((item) => ({
    fullName: item.fullName,
    roleLabel: item.roleLabel ?? null,
    phone: item.phone ?? null,
    email: item.email ?? null,
    notes: item.notes ?? null,
  }));
}

export async function createClient(input: ClientInput) {
  return prisma.$transaction(async (transaction) => {
    const code = input.code?.trim() ? input.code.trim().toUpperCase() : await nextClientCodeTransaction(transaction);
    const existing = await transaction.client.findUnique({ where: { code } });

    if (existing) {
      throw badRequest("Client code already exists");
    }

    const client = await transaction.client.create({
      data: {
        code,
        companyName: input.companyName,
        contactPerson: input.contactPerson ?? null,
        familyLabel: input.familyLabel ?? null,
        zoneLabel: input.zoneLabel ?? null,
        priceCategoryLabel: input.priceCategoryLabel ?? null,
        phone: input.phone ?? null,
        fax: input.fax ?? null,
        email: input.email || null,
        website: input.website ?? null,
        address: input.address ?? null,
        city: input.city ?? null,
        region: input.region ?? null,
        taxRegistration: input.taxRegistration ?? null,
        creditLimit: input.creditLimit,
        currentBalance: input.currentBalance,
        paymentTerms: input.paymentTerms ?? null,
        notes: input.notes ?? null,
        isActive: input.isActive,
        isBlocked: input.isBlocked,
        paymentDueDays: input.paymentDueDays,
        deliveryDueDays: input.deliveryDueDays,
        extraDiscountRate: input.extraDiscountRate,
        openingBalance: input.openingBalance,
        withholdingRate: input.withholdingRate,
        taxLabel: input.taxLabel ?? null,
        stampFiscalEnabled: input.stampFiscalEnabled,
        vatExempt: input.vatExempt,
        vatLiabilityStatus: input.vatLiabilityStatus,
        exemptionNumber: input.exemptionNumber ?? null,
        exemptionValidUntil: input.exemptionValidUntil ?? null,
        allowTemporaryGlobalPrice: input.allowTemporaryGlobalPrice,
        comment: input.comment ?? null,
        logoUrl: input.logoUrl ?? null,
        addresses: {
          create: sanitizeClientAddresses(input.addresses),
        },
        contacts: {
          create: sanitizeClientContacts(input.contacts),
        },
      },
      include: {
        addresses: true,
        contacts: true,
      },
    });

    return mapClient(client);
  });
}

export async function updateClient(id: string, input: ClientInput) {
  return prisma.$transaction(async (transaction) => {
    const existing = await transaction.client.findUnique({ where: { id } });

    if (!existing) {
      throw notFound("Client not found");
    }

    const nextCode = input.code?.trim() ? input.code.trim().toUpperCase() : existing.code;
    const duplicate = await transaction.client.findFirst({
      where: {
        code: nextCode,
        id: {
          not: id,
        },
      },
    });

    if (duplicate) {
      throw badRequest("Client code already exists");
    }

    await transaction.clientAddress.deleteMany({ where: { clientId: id } });
    await transaction.clientContact.deleteMany({ where: { clientId: id } });

    const client = await transaction.client.update({
      where: { id },
      data: {
        code: nextCode,
        companyName: input.companyName,
        contactPerson: input.contactPerson ?? null,
        familyLabel: input.familyLabel ?? null,
        zoneLabel: input.zoneLabel ?? null,
        priceCategoryLabel: input.priceCategoryLabel ?? null,
        phone: input.phone ?? null,
        fax: input.fax ?? null,
        email: input.email || null,
        website: input.website ?? null,
        address: input.address ?? null,
        city: input.city ?? null,
        region: input.region ?? null,
        taxRegistration: input.taxRegistration ?? null,
        creditLimit: input.creditLimit,
        currentBalance: input.currentBalance,
        paymentTerms: input.paymentTerms ?? null,
        notes: input.notes ?? null,
        isActive: input.isActive,
        isBlocked: input.isBlocked,
        paymentDueDays: input.paymentDueDays,
        deliveryDueDays: input.deliveryDueDays,
        extraDiscountRate: input.extraDiscountRate,
        openingBalance: input.openingBalance,
        withholdingRate: input.withholdingRate,
        taxLabel: input.taxLabel ?? null,
        stampFiscalEnabled: input.stampFiscalEnabled,
        vatExempt: input.vatExempt,
        vatLiabilityStatus: input.vatLiabilityStatus,
        exemptionNumber: input.exemptionNumber ?? null,
        exemptionValidUntil: input.exemptionValidUntil ?? null,
        allowTemporaryGlobalPrice: input.allowTemporaryGlobalPrice,
        comment: input.comment ?? null,
        logoUrl: input.logoUrl ?? null,
        addresses: {
          create: sanitizeClientAddresses(input.addresses),
        },
        contacts: {
          create: sanitizeClientContacts(input.contacts),
        },
      },
      include: {
        addresses: true,
        contacts: true,
      },
    });

    return mapClient(client);
  });
}

export async function deleteClient(id: string) {
  const existing = await prisma.client.findUnique({ where: { id } });

  if (!existing) {
    throw notFound("Client not found");
  }

  await prisma.client.delete({ where: { id } });
}

async function nextSupplierCodeTransaction(transaction: Prisma.TransactionClient) {
  await transaction.$executeRaw`
    SELECT pg_advisory_xact_lock(hashtext('supplier-code-sequence'))
  `;

  const numericRows = await transaction.$queryRaw<Array<{ code: string }>>`
    SELECT "code"
    FROM "Supplier"
    WHERE "code" ~ '^[0-9]+$'
      AND CAST("code" AS BIGINT) >= 40100000
    ORDER BY CAST("code" AS BIGINT) DESC
    LIMIT 1
  `;

  const currentValue = numericRows[0]?.code ? Number.parseInt(numericRows[0].code, 10) : 40099999;
  const nextValue = Number.isFinite(currentValue) ? currentValue + 1 : 40100000;
  return String(nextValue);
}

export async function getNextSupplierCode() {
  return {
    code: await nextSupplierCodeTransaction(prisma),
  };
}

export async function listSuppliers(search?: string) {
  const suppliers = await prisma.supplier.findMany({
    where: search
      ? {
          OR: [
            { code: contains(search) },
            { companyName: contains(search) },
            { contactPerson: contains(search) },
            { phone: contains(search) },
            { city: contains(search) },
          ],
        }
      : undefined,
    orderBy: [{ isActive: "desc" }, { companyName: "asc" }],
  });

  return suppliers.map((supplier) => ({
    id: supplier.id,
    code: supplier.code,
    companyName: supplier.companyName,
    contactPerson: supplier.contactPerson,
    phone: supplier.phone,
    email: supplier.email,
    address: supplier.address,
    city: supplier.city,
    region: supplier.region,
    taxRegistration: supplier.taxRegistration,
    paymentTerms: supplier.paymentTerms,
    currentBalance: decimalToNumber(supplier.currentBalance),
    notes: supplier.notes,
    isActive: supplier.isActive,
    createdAt: supplier.createdAt.toISOString(),
  }));
}

export async function createSupplier(input: {
  code?: string | null;
  companyName: string;
  contactPerson?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  city?: string | null;
  region?: string | null;
  taxRegistration?: string | null;
  paymentTerms?: string | null;
  currentBalance: number;
  notes?: string | null;
  isActive: boolean;
}) {
  return prisma.$transaction(async (transaction) => {
    const code = input.code?.trim() ? input.code.trim().toUpperCase() : await nextSupplierCodeTransaction(transaction);
    const existing = await transaction.supplier.findUnique({ where: { code } });

    if (existing) {
      throw badRequest("Supplier code already exists");
    }

    return transaction.supplier.create({
      data: {
        ...input,
        code,
        email: input.email || null,
        contactPerson: input.contactPerson ?? null,
        phone: input.phone ?? null,
        address: input.address ?? null,
        city: input.city ?? null,
        region: input.region ?? null,
        taxRegistration: input.taxRegistration ?? null,
        paymentTerms: input.paymentTerms ?? null,
        notes: input.notes ?? null,
      },
    });
  });
}

export async function updateSupplier(id: string, input: Parameters<typeof createSupplier>[0]) {
  const existing = await prisma.supplier.findUnique({ where: { id } });

  if (!existing) {
    throw notFound("Supplier not found");
  }

  const code = input.code?.trim() ? input.code.trim().toUpperCase() : existing.code;

  return prisma.supplier.update({
    where: { id },
    data: {
      ...input,
      code,
      email: input.email || null,
      contactPerson: input.contactPerson ?? null,
      phone: input.phone ?? null,
      address: input.address ?? null,
      city: input.city ?? null,
      region: input.region ?? null,
      taxRegistration: input.taxRegistration ?? null,
      paymentTerms: input.paymentTerms ?? null,
      notes: input.notes ?? null,
    },
  });
}

export async function deleteSupplier(id: string) {
  const existing = await prisma.supplier.findUnique({ where: { id } });

  if (!existing) {
    throw notFound("Supplier not found");
  }

  await prisma.supplier.delete({ where: { id } });
}

export async function lockPartnerRowTransaction(
  transaction: Prisma.TransactionClient,
  partnerType: "CLIENT" | "SUPPLIER",
  id: string,
) {
  if (partnerType === "CLIENT") {
    await transaction.$executeRaw`SELECT "id" FROM "Client" WHERE "id" = ${id} FOR UPDATE`;
  } else {
    await transaction.$executeRaw`SELECT "id" FROM "Supplier" WHERE "id" = ${id} FOR UPDATE`;
  }
}

export async function getPartnerByIdTransaction(
  transaction: Prisma.TransactionClient,
  partnerType: "CLIENT" | "SUPPLIER",
  id: string,
) {
  if (partnerType === "CLIENT") {
    return transaction.client.findUnique({ where: { id } });
  } else {
    return transaction.supplier.findUnique({ where: { id } });
  }
}

export async function adjustPartnerBalanceTransaction(
  transaction: Prisma.TransactionClient,
  params: {
    partnerType: "CLIENT" | "SUPPLIER";
    partnerId: string;
    balanceDelta: number | Prisma.Decimal;
  },
) {
  const deltaNum = typeof params.balanceDelta === "number" ? params.balanceDelta : decimalToNumber(params.balanceDelta);
  const data =
    deltaNum >= 0
      ? { currentBalance: { increment: deltaNum } }
      : { currentBalance: { decrement: Math.abs(deltaNum) } };

  if (params.partnerType === "CLIENT") {
    return transaction.client.update({
      where: { id: params.partnerId },
      data,
    });
  } else {
    return transaction.supplier.update({
      where: { id: params.partnerId },
      data,
    });
  }
}

export async function recordPartnerLedgerEntryTransaction(
  transaction: Prisma.TransactionClient,
  params: {
    partnerType: "CLIENT" | "SUPPLIER";
    partnerId: string;
    documentId?: string | null;
    paymentId?: string | null;
    entryDate: Date;
    description: string;
    debitAmount: number | Prisma.Decimal;
    creditAmount: number | Prisma.Decimal;
  },
) {
  return transaction.accountLedgerEntry.create({
    data: {
      partnerType: params.partnerType,
      clientId: params.partnerType === "CLIENT" ? params.partnerId : null,
      supplierId: params.partnerType === "SUPPLIER" ? params.partnerId : null,
      documentId: params.documentId ?? null,
      paymentId: params.paymentId ?? null,
      entryDate: params.entryDate,
      description: params.description,
      debitAmount: params.debitAmount,
      creditAmount: params.creditAmount,
    },
  });
}

export async function countActivePartners(type: "CLIENT" | "SUPPLIER"): Promise<number> {
  if (type === "CLIENT") {
    return prisma.client.count({ where: { isActive: true } });
  } else {
    return prisma.supplier.count({ where: { isActive: true } });
  }
}
