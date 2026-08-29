import { PrismaClient } from "@prisma/client";
import { generateTEIFXml } from "./einvoicing.xml.js";
import { signTEIFXml } from "./einvoicing.signer.js";
import { TTNClient } from "./einvoicing.client.js";
import { TEIFInvoiceData, TEIFLineItem, TEIFTaxBreakdown } from "./einvoicing.types.js";

export class EInvoicingService {
  private ttnClient: TTNClient;

  constructor(private prisma: PrismaClient, ttnClient?: TTNClient) {
    this.ttnClient = ttnClient || new TTNClient();
  }

  async generateAndQueueEInvoice(documentId: string): Promise<any> {
    const document = await this.prisma.businessDocument.findUnique({
      where: { id: documentId },
      include: {
        lines: {
          include: {
            product: true,
          },
        },
        client: true,
      },
    });

    if (!document) {
      throw new Error(`Document introuvable: ${documentId}`);
    }

    if (document.type !== "SALES_INVOICE" && document.type !== "CREDIT_NOTE") {
      // E-invoicing applies strictly to commercial sales invoices and credit notes (avoirs)
      return null;
    }

    const companyProfile = await this.prisma.companyProfile.findFirst();

    // Map lines
    let totalGross = 0;
    let totalDiscount = 0;

    const lines: TEIFLineItem[] = document.lines.map((l, index) => {
      const qty = Number(l.quantity);
      const price = Number(l.unitPrice);
      const disc = Number(l.discountAmount);
      const subtotal = Number(l.lineSubtotal);
      const taxAmt = Number(l.lineTaxAmount);
      const total = Number(l.lineTotal);

      totalGross += qty * price;
      totalDiscount += disc;

      return {
        id: l.id,
        lineNumber: index + 1,
        productCode: l.product?.code || "DIVERS",
        description: l.description || l.product?.name || "Article",
        unitLabel: l.product?.unitLabel || "Piece",
        quantity: qty,
        unitPriceHT: price,
        discountRate: 0,
        discountAmount: disc,
        taxRate: Number(l.taxRate),
        lineSubtotalHT: subtotal,
        lineTaxAmount: taxAmt,
        lineTotalTTC: total,
      };
    });

    // Group tax breakdowns
    const taxMap = new Map<number, { base: number; tax: number }>();
    for (const line of lines) {
      const existing = taxMap.get(line.taxRate) || { base: 0, tax: 0 };
      existing.base += line.lineSubtotalHT;
      existing.tax += line.lineTaxAmount;
      taxMap.set(line.taxRate, existing);
    }

    const taxBreakdowns: TEIFTaxBreakdown[] = Array.from(taxMap.entries()).map(([taxRate, val]) => ({
      taxRate,
      taxableBaseAmount: val.base,
      taxAmount: val.tax,
    }));

    const teifData: TEIFInvoiceData = {
      invoiceNumber: document.documentNumber,
      issueDate: document.issueDate.toISOString(),
      currencyCode: "TND",
      documentType: document.type === "CREDIT_NOTE" ? "381" : "380",
      supplier: {
        matriculeFiscal: companyProfile?.taxRegistration || "0000000/A/M/000",
        codeTva: "VAT",
        codeCategorie: "M",
        nomEntreprise: companyProfile?.companyName || "Société EL AWDA EDITIONS",
        adresse: companyProfile?.addressLine1 || "Tunis",
        ville: companyProfile?.city || "Tunis",
        pays: "Tunisie",
        telephone: companyProfile?.phone || undefined,
        email: companyProfile?.email || undefined,
      },
      customer: {
        matriculeFiscal: document.client?.taxRegistration || undefined,
        cin: undefined,
        nomClient: document.client?.companyName || "Client Comptoir",
        adresse: document.client?.address || "Tunisie",
        ville: document.client?.city || "Tunis",
        pays: "Tunisie",
        isAssujetti: document.client?.vatLiabilityStatus === "ASSUJETTI",
      },
      lines,
      taxBreakdowns,
      totalGrossHT: totalGross,
      totalDiscountHT: totalDiscount,
      totalNetHT: Number(document.subtotal),
      totalTVA: Number(document.taxAmount),
      timbreFiscal: 1.000,
      fodecAmount: 0.000,
      netToPayTTC: Number(document.totalAmount),
    };

    const rawXml = generateTEIFXml(teifData);
    const signResult = signTEIFXml(rawXml);

    const existingRecord = await this.prisma.eInvoiceRecord.findUnique({
      where: { documentId },
    });

    let eInvoiceRecord;
    if (existingRecord) {
      eInvoiceRecord = await this.prisma.eInvoiceRecord.update({
        where: { id: existingRecord.id },
        data: {
          rawXml,
          signedXml: signResult.signedXml,
          signatureAlgorithm: signResult.algorithm,
          certificateSerial: signResult.certificateSerial,
          status: "PENDING",
          updatedAt: new Date(),
        },
      });
    } else {
      eInvoiceRecord = await this.prisma.eInvoiceRecord.create({
        data: {
          documentId,
          rawXml,
          signedXml: signResult.signedXml,
          signatureAlgorithm: signResult.algorithm,
          certificateSerial: signResult.certificateSerial,
          status: "PENDING",
        },
      });
    }

    await this.prisma.eInvoiceAuditLog.create({
      data: {
        eInvoiceRecordId: eInvoiceRecord.id,
        action: "GENERATE_AND_QUEUE",
        previousStatus: existingRecord?.status || null,
        newStatus: "PENDING",
        details: `Facture electronique TEIF XML generee et mise en file d'attente (Digest: ${signResult.digestValue.substring(0, 16)}...)`,
      },
    });

    // Attempt immediate transmission
    return this.submitEInvoice(eInvoiceRecord.id);
  }

  async submitEInvoice(eInvoiceId: string): Promise<any> {
    const record = await this.prisma.eInvoiceRecord.findUnique({
      where: { id: eInvoiceId },
      include: { document: true },
    });

    if (!record || !record.signedXml) {
      throw new Error(`Enregistrement e-facture invalide: ${eInvoiceId}`);
    }

    const ttnResult = await this.ttnClient.submitSignedInvoice(
      record.signedXml,
      record.document.documentNumber
    );

    const updatedRecord = await this.prisma.eInvoiceRecord.update({
      where: { id: eInvoiceId },
      data: {
        status: ttnResult.validationStatus,
        ttnReference: ttnResult.ttnReference || record.ttnReference,
        qrCodeData: ttnResult.qrCodeData || record.qrCodeData,
        submittedAt: new Date(),
        validatedAt: ttnResult.validationStatus === "ACCEPTED" ? new Date() : null,
        rejectionCode: ttnResult.rejectionCode || null,
        rejectionReason: ttnResult.rejectionReason || null,
        retryCount: { increment: 1 },
        lastError: ttnResult.success ? null : ttnResult.rejectionReason,
      },
    });

    await this.prisma.eInvoiceAuditLog.create({
      data: {
        eInvoiceRecordId: record.id,
        action: "TTN_TRANSMISSION",
        previousStatus: record.status,
        newStatus: ttnResult.validationStatus,
        details: ttnResult.success
          ? `Validation TTN reussie (Ref: ${ttnResult.ttnReference})`
          : `Rejet ou erreur de transmission TTN: ${ttnResult.rejectionReason}`,
        responsePayload: ttnResult.rawResponse || null,
      },
    });

    return updatedRecord;
  }

  async getEInvoiceByDocument(documentId: string) {
    return this.prisma.eInvoiceRecord.findUnique({
      where: { documentId },
      include: {
        auditLogs: {
          orderBy: { createdAt: "desc" },
        },
      },
    });
  }

  async getComplianceSummary() {
    const [totalInvoices, accepted, pending, rejected] = await Promise.all([
      this.prisma.eInvoiceRecord.count(),
      this.prisma.eInvoiceRecord.count({ where: { status: "ACCEPTED" } }),
      this.prisma.eInvoiceRecord.count({ where: { status: "PENDING" } }),
      this.prisma.eInvoiceRecord.count({ where: { status: "REJECTED" } }),
    ]);

    return {
      totalInvoices,
      accepted,
      pending,
      rejected,
      complianceRate: totalInvoices > 0 ? Math.round((accepted / totalInvoices) * 100) : 100,
    };
  }
}