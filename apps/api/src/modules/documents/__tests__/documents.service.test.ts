import { beforeEach, describe, expect, it, vi } from "vitest";

let transactionMock: any;

const { applyStockDeltaTransactionMock } = vi.hoisted(() => ({
  applyStockDeltaTransactionMock: vi.fn(),
}));

vi.mock("../../../lib/prisma.js", () => ({
  prisma: {
    $transaction: async (callback: (transaction: unknown) => Promise<unknown>) => callback(transactionMock),
  },
}));

vi.mock("../../inventory/inventory.service.js", () => ({
  applyStockDeltaTransaction: applyStockDeltaTransactionMock,
}));

import { createBusinessDocument, generateBusinessDocument, validateBusinessDocument } from "../documents.service.js";

function buildMappedDocument(overrides: Record<string, unknown> = {}) {
  return {
    id: "doc-1",
    documentNumber: "BL00001/2026",
    domain: "SALES",
    type: "DELIVERY_NOTE",
    status: "VALIDATED",
    issueDate: new Date("2026-07-19T00:00:00.000Z"),
    dueDate: null,
    clientId: "client-1",
    client: { companyName: "Atlas School Supplies" },
    supplierId: null,
    supplier: null,
    warehouseId: "wh-1",
    warehouse: { name: "Main Warehouse" },
    createdBy: { fullName: "System Administrator" },
    validatedBy: { fullName: "System Administrator" },
    subtotal: 100,
    taxAmount: 19,
    totalAmount: 119,
    notes: null,
    validatedAt: new Date("2026-07-19T01:00:00.000Z"),
    createdAt: new Date("2026-07-19T00:00:00.000Z"),
    updatedAt: new Date("2026-07-19T01:00:00.000Z"),
    lines: [
      {
        id: "line-1",
        productId: "prod-1",
        product: { code: "PEN-001", name: "Pen" },
        description: null,
        quantity: 2,
        fulfilledQuantity: 0,
        unitPrice: 50,
        discountAmount: 0,
        taxRate: 19,
        lineSubtotal: 100,
        lineTaxAmount: 19,
        lineTotal: 119,
      },
    ],
    outgoingLinks: [],
    incomingLinks: [],
    ...overrides,
  };
}

describe("documents.service P0 safeguards", () => {
  beforeEach(() => {
    applyStockDeltaTransactionMock.mockReset();
    transactionMock = {
      $executeRaw: vi.fn(),
      $queryRaw: vi.fn(),
      fiscalSettings: {
        findUnique: vi.fn(),
      },
      businessDocument: {
        findUnique: vi.fn(),
        update: vi.fn(),
        create: vi.fn(),
        count: vi.fn(),
      },
      businessDocumentLink: {
        findFirst: vi.fn(),
      },
      accountLedgerEntry: {
        create: vi.fn(),
      },
      client: {
        findUnique: vi.fn(),
        update: vi.fn(),
      },
      supplier: {
        findUnique: vi.fn(),
        update: vi.fn(),
      },
      warehouse: {
        findUnique: vi.fn(),
      },
      product: {
        findMany: vi.fn(),
      },
      businessDocumentLine: {
        findFirst: vi.fn(),
        update: vi.fn(),
      },
    };
  });

  it("executes the advisory lock without deserializing PostgreSQL void", async () => {
    transactionMock.$executeRaw.mockResolvedValue(1);
    transactionMock.fiscalSettings.findUnique.mockResolvedValue({ deliveryPrefix: "BL" });
    transactionMock.client.findUnique.mockResolvedValue({ id: "client-1" });
    transactionMock.warehouse.findUnique.mockResolvedValue({ id: "wh-1" });
    transactionMock.product.findMany.mockResolvedValue([{ id: "prod-1" }]);
    transactionMock.businessDocument.count.mockResolvedValue(0);
    transactionMock.businessDocument.create.mockResolvedValue(buildMappedDocument({ status: "DRAFT" }));

    const result = await createBusinessDocument({
      type: "DELIVERY_NOTE",
      issueDate: new Date("2026-07-21T00:00:00.000Z"),
      clientId: "client-1",
      warehouseId: "wh-1",
      createdById: "user-1",
      lines: [{
        productId: "prod-1",
        quantity: 2,
        unitPrice: 50,
        discountAmount: 0,
        taxRate: 19,
      }],
    });

    expect(transactionMock.$executeRaw).toHaveBeenCalledTimes(1);
    expect(transactionMock.$queryRaw).not.toHaveBeenCalled();
    expect(transactionMock.businessDocument.create).toHaveBeenCalled();
    expect(result.documentNumber).toBe("BL00001/2026");
  });

  it("returns the existing validated document without reposting stock", async () => {
    const validatedDocument = buildMappedDocument();

    transactionMock.$queryRaw.mockResolvedValue([{ id: "doc-1" }]);
    transactionMock.businessDocument.findUnique
      .mockResolvedValueOnce(buildMappedDocument({ status: "VALIDATED" }))
      .mockResolvedValueOnce(validatedDocument);

    const result = await validateBusinessDocument("doc-1", "user-1");

    expect(applyStockDeltaTransactionMock).not.toHaveBeenCalled();
    expect(transactionMock.businessDocument.update).not.toHaveBeenCalled();
    expect(result.status).toBe("VALIDATED");
    expect(result.documentNumber).toBe("BL00001/2026");
  });

  it("generates a target document only once per source and target type", async () => {
    const generatedDocument = buildMappedDocument({
      id: "doc-2",
      documentNumber: "FAC00001/2026",
      type: "SALES_INVOICE",
    });

    transactionMock.$queryRaw.mockResolvedValue([{ id: "doc-1" }]);
    transactionMock.businessDocument.findUnique
      .mockResolvedValueOnce(
        buildMappedDocument({
          status: "VALIDATED",
          type: "DELIVERY_NOTE",
          outgoingLinks: [],
          incomingLinks: [],
          lines: [
            {
              id: "line-1",
              productId: "prod-1",
              description: null,
              quantity: 2,
              unitPrice: 50,
              discountAmount: 0,
              taxRate: 19,
              lineSubtotal: 100,
              lineTaxAmount: 19,
              lineTotal: 119,
            },
          ],
        }),
      )
      .mockResolvedValueOnce(generatedDocument);
    transactionMock.businessDocumentLink.findFirst.mockResolvedValue({
      targetDocumentId: "doc-2",
    });

    const result = await generateBusinessDocument("doc-1", "SALES_INVOICE", "user-1");

    expect(transactionMock.businessDocument.create).not.toHaveBeenCalled();
    expect(result.id).toBe("doc-2");
    expect(result.type).toBe("SALES_INVOICE");
  });

  it("blocks concurrent edit when another user validates the document (Item 5 Concurrency)", async () => {
    transactionMock.$queryRaw.mockResolvedValue([{ id: "doc-1" }]);
    // Simulate User A's transaction validated the document just before User B's update acquires lock
    transactionMock.businessDocument.findUnique.mockResolvedValueOnce(
      buildMappedDocument({ status: "VALIDATED" }),
    );

    const updateInput = {
      type: "DELIVERY_NOTE" as const,
      issueDate: new Date(),
      clientId: "client-1",
      warehouseId: "wh-1",
      lines: [
        {
          productId: "prod-1",
          quantity: 5,
          unitPrice: 50,
          discountAmount: 0,
          taxRate: 19,
        },
      ],
    };

    await expect(
      import("../documents.service.js").then((m) =>
        m.updateBusinessDocument("doc-1", updateInput as any),
      ),
    ).rejects.toThrow("Validated or cancelled documents cannot be edited");
  });
});

