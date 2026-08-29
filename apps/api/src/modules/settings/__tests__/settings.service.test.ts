import { describe, expect, it, vi } from "vitest";
import { getFiscalSettings, updateFiscalSettings } from "../settings.service.js";
import { prisma } from "../../../lib/prisma.js";
import { Prisma } from "@prisma/client";

describe("settings.service - Configurable Tax, Currency & Localization", () => {
  it("should return default Tunisian fiscal settings preserving existing behavior", async () => {
    vi.spyOn(prisma.companyProfile, "upsert").mockResolvedValue({
      id: "default",
      companyName: "Société EL AWDA EDITIONS",
      tradeName: null,
      addressLine1: "Rue de la Papeterie",
      addressLine2: null,
      city: "Tunis",
      region: null,
      postalCode: null,
      country: "Tunisie",
      phone: null,
      email: null,
      website: null,
      taxRegistration: "1234567/A/M/000",
      registerNumber: null,
      defaultWarehouseId: null,
      defaultWarehouse: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as any);

    vi.spyOn(prisma.fiscalSettings, "upsert").mockResolvedValue({
      id: "default",
      currencyCode: "TND",
      currencySymbol: "DT",
      activeLanguage: "fr",
      localeCode: "fr-TN",
      defaultVatRate: new Prisma.Decimal(19),
      reducedVatRate: new Prisma.Decimal(13),
      superReducedVatRate: new Prisma.Decimal(7),
      fodecEnabled: false,
      fodecRate: new Prisma.Decimal(0),
      stampDutyEnabled: false,
      stampDutyAmount: new Prisma.Decimal(0),
      quotationValidityDays: 15,
      paymentTermsDays: 30,
      invoicePrefix: "FV",
      deliveryPrefix: "BL",
      supplierInvoicePrefix: "FA",
      quotationPrefix: "DV",
      purchaseOrderPrefix: "BCF",
      clientOrderPrefix: "BCC",
      createdAt: new Date(),
      updatedAt: new Date(),
    } as any);

    const settings = await getFiscalSettings();

    expect(settings.currencyCode).toBe("TND");
    expect(settings.currencySymbol).toBe("DT");
    expect(settings.activeLanguage).toBe("fr");
    expect(settings.localeCode).toBe("fr-TN");
    expect(settings.defaultVatRate).toBe(19);
    expect(settings.reducedVatRate).toBe(13);
    expect(settings.superReducedVatRate).toBe(7);
  });

  it("should allow updating configurable currency, tax rates, and active language", async () => {
    vi.spyOn(prisma.fiscalSettings, "upsert").mockResolvedValue({
      id: "default",
      currencyCode: "EUR",
      currencySymbol: "€",
      activeLanguage: "en",
      localeCode: "en-US",
      defaultVatRate: new Prisma.Decimal(20),
      reducedVatRate: new Prisma.Decimal(10),
      superReducedVatRate: new Prisma.Decimal(5.5),
      fodecEnabled: false,
      fodecRate: new Prisma.Decimal(0),
      stampDutyEnabled: false,
      stampDutyAmount: new Prisma.Decimal(0),
      quotationValidityDays: 30,
      paymentTermsDays: 60,
      invoicePrefix: "INV",
      deliveryPrefix: "DN",
      supplierInvoicePrefix: "SINV",
      quotationPrefix: "QT",
      purchaseOrderPrefix: "PO",
      clientOrderPrefix: "SO",
      createdAt: new Date(),
      updatedAt: new Date(),
    } as any);

    const updated = await updateFiscalSettings({
      currencyCode: "EUR",
      currencySymbol: "€",
      activeLanguage: "en",
      localeCode: "en-US",
      defaultVatRate: 20,
      reducedVatRate: 10,
      superReducedVatRate: 5.5,
      fodecEnabled: false,
      fodecRate: 0,
      stampDutyEnabled: false,
      stampDutyAmount: 0,
      quotationValidityDays: 30,
      paymentTermsDays: 60,
      invoicePrefix: "INV",
      deliveryPrefix: "DN",
      supplierInvoicePrefix: "SINV",
      quotationPrefix: "QT",
      purchaseOrderPrefix: "PO",
      clientOrderPrefix: "SO",
    });

    expect(updated.currencyCode).toBe("EUR");
    expect(updated.currencySymbol).toBe("€");
    expect(updated.activeLanguage).toBe("en");
    expect(updated.defaultVatRate).toBe(20);
    expect(updated.invoicePrefix).toBe("INV");
  });
});