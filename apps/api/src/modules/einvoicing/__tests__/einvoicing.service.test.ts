import { describe, expect, it, vi } from "vitest";
import { generateTEIFXml } from "../einvoicing.xml.js";
import { signTEIFXml } from "../einvoicing.signer.js";
import { EInvoicingService } from "../einvoicing.service.js";
import { TTNClient } from "../einvoicing.client.js";
import { TEIFInvoiceData } from "../einvoicing.types.js";

const sampleInvoiceData: TEIFInvoiceData = {
  invoiceNumber: "FAC-2026-0001",
  issueDate: "2026-08-20T10:00:00.000Z",
  currencyCode: "TND",
  documentType: "380",
  supplier: {
    matriculeFiscal: "1234567/A/M/000",
    codeTva: "VAT",
    codeCategorie: "M",
    nomEntreprise: "Société EL AWDA EDITIONS",
    adresse: "Rue de la Papeterie",
    ville: "Tunis",
    pays: "Tunisie",
  },
  customer: {
    matriculeFiscal: "9876543/B/N/000",
    nomClient: "Librairie Centrale",
    adresse: "Avenue Habib Bourguiba",
    ville: "Sousse",
    pays: "Tunisie",
    isAssujetti: true,
  },
  lines: [
    {
      id: "line-1",
      lineNumber: 1,
      productCode: "STYLO-BLEU",
      description: "Stylo à bille bleu",
      unitLabel: "Piece",
      quantity: 50,
      unitPriceHT: 0.800,
      discountRate: 0,
      discountAmount: 0,
      taxRate: 19.00,
      lineSubtotalHT: 40.000,
      lineTaxAmount: 7.600,
      lineTotalTTC: 47.600,
    },
  ],
  taxBreakdowns: [
    {
      taxRate: 19.00,
      taxableBaseAmount: 40.000,
      taxAmount: 7.600,
    },
  ],
  totalGrossHT: 40.000,
  totalDiscountHT: 0.000,
  totalNetHT: 40.000,
  totalTVA: 7.600,
  timbreFiscal: 1.000,
  fodecAmount: 0.000,
  netToPayTTC: 48.600,
};

describe("Tunisia e-Invoicing (TEIF / TTN / El Fatoora)", () => {
  it("should generate compliant TEIF UBL 2.1 XML structure", () => {
    const xml = generateTEIFXml(sampleInvoiceData);

    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain('<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"');
    expect(xml).toContain("<cbc:UBLVersionID>2.1</cbc:UBLVersionID>");
    expect(xml).toContain("<cbc:ID>FAC-2026-0001</cbc:ID>");
    expect(xml).toContain("1234567/A/M/000");
    expect(xml).toContain("Société EL AWDA EDITIONS");
    expect(xml).toContain("Librairie Centrale");
    expect(xml).toContain("<cbc:Percent>19.00</cbc:Percent>");
    expect(xml).toContain('<cbc:PayableAmount currencyID="TND">48.600</cbc:PayableAmount>');
  });

  it("should digitally sign TEIF XML with XAdES-B compliant envelope", () => {
    const rawXml = generateTEIFXml(sampleInvoiceData);
    const signResult = signTEIFXml(rawXml);

    expect(signResult.digestValue).toBeDefined();
    expect(signResult.signatureValue).toBeDefined();
    expect(signResult.algorithm).toContain("RSA-SHA256");
    expect(signResult.signedXml).toContain("<ds:Signature");
    expect(signResult.signedXml).toContain("<ds:DigestValue>");
    expect(signResult.signedXml).toContain("</Invoice>");
  });

  it("should generate, queue, and process e-invoice with full audit trail", async () => {
    let savedRecord: any = null;

    const mockPrisma: any = {
      businessDocument: {
        findUnique: vi.fn().mockResolvedValue({
          id: "doc-123",
          documentNumber: "FAC-2026-0001",
          type: "SALES_INVOICE",
          issueDate: new Date("2026-08-20T10:00:00Z"),
          currencyCode: "TND",
          grossAmount: 40.0,
          discountAmount: 0.0,
          subtotalAmount: 40.0,
          taxAmount: 7.6,
          stampFiscalAmount: 1.0,
          fodecAmount: 0.0,
          totalAmount: 48.6,
          client: {
            companyName: "Librairie Centrale",
            taxIdentificationNumber: "9876543/B/N/000",
            addressLine1: "Avenue Habib Bourguiba",
            city: "Sousse",
            vatLiabilityStatus: "ASSUJETTI",
          },
          lines: [
            {
              id: "line-1",
              description: "Stylo à bille bleu",
              quantity: 50,
              unitPrice: 0.8,
              discountAmount: 0,
              taxRate: 19,
              lineSubtotal: 40,
              lineTaxAmount: 7.6,
              lineTotal: 47.6,
              product: {
                code: "STYLO-BLEU",
                name: "Stylo à bille bleu",
                unitLabel: "Piece",
              },
            },
          ],
        }),
      },
      companyProfile: {
        findFirst: vi.fn().mockResolvedValue({
          companyName: "Société EL AWDA EDITIONS",
          taxRegistrationNumber: "1234567/A/M/000",
          addressLine1: "Rue de la Papeterie",
          city: "Tunis",
        }),
      },
      eInvoiceRecord: {
        findUnique: vi.fn().mockImplementation((args) => {
          if (args.where.documentId) return null;
          if (args.where.id) return { ...savedRecord, document: { documentNumber: "FAC-2026-0001" } };
          return null;
        }),
        create: vi.fn().mockImplementation((args) => {
          savedRecord = {
            id: "einv-001",
            ...args.data,
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          return savedRecord;
        }),
        update: vi.fn().mockImplementation((args) => {
          savedRecord = {
            ...savedRecord,
            ...args.data,
          };
          return savedRecord;
        }),
      },
      eInvoiceAuditLog: {
        create: vi.fn().mockResolvedValue({ id: "audit-001" }),
      },
    };

    const mockTtnClient = new TTNClient({ enabled: false }); // Sandbox mode
    const service = new EInvoicingService(mockPrisma, mockTtnClient);

    const result = await service.generateAndQueueEInvoice("doc-123");

    expect(result.status).toBe("ACCEPTED");
    expect(result.ttnReference).toContain("TTN-TN-2026-");
    expect(mockPrisma.eInvoiceRecord.create).toHaveBeenCalled();
    expect(mockPrisma.eInvoiceAuditLog.create).toHaveBeenCalledTimes(2); // Initial queue + TTN transmission
  });

  it("should handle TTN offline / network rejection gracefully without failing invoice", async () => {
    let savedRecord: any = null;

    const mockPrisma: any = {
      businessDocument: {
        findUnique: vi.fn().mockResolvedValue({
          id: "doc-456",
          documentNumber: "FAC-2026-0002",
          type: "SALES_INVOICE",
          issueDate: new Date(),
          grossAmount: 10,
          discountAmount: 0,
          subtotalAmount: 10,
          taxAmount: 1.9,
          totalAmount: 11.9,
          lines: [],
        }),
      },
      companyProfile: {
        findFirst: vi.fn().mockResolvedValue(null),
      },
      eInvoiceRecord: {
        findUnique: vi.fn().mockImplementation((args) => {
          if (args.where.documentId) return null;
          if (args.where.id) return { ...savedRecord, document: { documentNumber: "FAC-2026-0002" } };
          return null;
        }),
        create: vi.fn().mockImplementation((args) => {
          savedRecord = {
            id: "einv-002",
            ...args.data,
          };
          return savedRecord;
        }),
        update: vi.fn().mockImplementation((args) => {
          savedRecord = {
            ...savedRecord,
            ...args.data,
          };
          return savedRecord;
        }),
      },
      eInvoiceAuditLog: {
        create: vi.fn().mockResolvedValue({ id: "audit-002" }),
      },
    };

    // Simulate TTN error
    const mockTtnClient: any = {
      submitSignedInvoice: vi.fn().mockResolvedValue({
        success: false,
        validationStatus: "PENDING",
        rejectionReason: "TTN Gateway Timeout",
      }),
    };

    const service = new EInvoicingService(mockPrisma, mockTtnClient);
    const result = await service.generateAndQueueEInvoice("doc-456");

    expect(result.status).toBe("PENDING");
    expect(result.lastError).toBe("TTN Gateway Timeout");
  });
});