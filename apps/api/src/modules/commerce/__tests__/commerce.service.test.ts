import { beforeEach, describe, expect, it, vi } from "vitest";

import { AppError } from "../../../lib/errors.js";

let transactionMock: any;

vi.mock("../../../lib/prisma.js", () => ({
  prisma: {
    fiscalSettings: {
      findUnique: vi.fn().mockResolvedValue({
        invoicePrefix: "FV",
        supplierInvoicePrefix: "FA",
      }),
    },
    $transaction: async (callback: (transaction: unknown) => Promise<unknown>) => callback(transactionMock),
  },
}));

import { createPayment } from "../commerce.service.js";

describe("commerce.service payment safeguards", () => {
  beforeEach(() => {
    transactionMock = {
      $queryRaw: vi.fn().mockResolvedValue([{ id: "locked" }]),
      paymentMethod: {
        findUnique: vi.fn().mockResolvedValue({
          id: "pm-1",
          isActive: true,
          name: "Especes",
        }),
      },
      salesInvoice: {
        findUnique: vi.fn().mockResolvedValue({
          id: "si-1",
          clientId: "client-1",
          status: "POSTED",
          totalAmount: 100,
          paidAmount: 95,
          invoiceNumber: "FV-001",
          client: { companyName: "Atlas" },
        }),
        update: vi.fn(),
      },
      purchaseInvoice: {
        findUnique: vi.fn(),
        update: vi.fn(),
      },
      client: {
        findUnique: vi.fn().mockResolvedValue({
          id: "client-1",
          currentBalance: 80,
        }),
        update: vi.fn(),
      },
      supplier: {
        findUnique: vi.fn(),
        update: vi.fn(),
      },
      payment: {
        create: vi.fn().mockResolvedValue({
          id: "pay-1",
          paymentNumber: "REG-20260719000000-1234",
          direction: "INBOUND",
          paymentMethodId: "pm-1",
          paymentMethod: { name: "Especes" },
          clientId: "client-1",
          client: { companyName: "Atlas" },
          supplierId: null,
          supplier: null,
          salesInvoiceId: "si-1",
          salesInvoice: { invoiceNumber: "FV-001" },
          purchaseInvoiceId: null,
          purchaseInvoice: null,
          paymentDate: new Date("2026-07-19T00:00:00.000Z"),
          amount: 5,
          notes: null,
          createdAt: new Date("2026-07-19T00:00:00.000Z"),
        }),
      },
      accountLedgerEntry: {
        create: vi.fn().mockResolvedValue({ id: "entry-1" }),
      },
    };
  });

  it("locks the invoice and client rows before posting an inbound payment", async () => {
    const result = await createPayment({
      direction: "INBOUND",
      paymentMethodId: "pm-1",
      salesInvoiceId: "si-1",
      paymentDate: new Date("2026-07-19T00:00:00.000Z"),
      amount: 5,
      createdById: "user-1",
    });

    expect(transactionMock.$queryRaw).toHaveBeenCalledTimes(2);
    expect(transactionMock.salesInvoice.update).toHaveBeenCalledWith({
      where: { id: "si-1" },
      data: {
        paidAmount: 100,
        paymentStatus: "PAID",
      },
    });
    expect(transactionMock.client.update).toHaveBeenCalledWith({
      where: { id: "client-1" },
      data: {
        currentBalance: {
          decrement: 5,
        },
      },
    });
    expect(result.paymentNumber).toContain("REG-");
  });

  it("rejects overpayments after reading the locked invoice balance", async () => {
    await expect(
      createPayment({
        direction: "INBOUND",
        paymentMethodId: "pm-1",
        salesInvoiceId: "si-1",
        paymentDate: new Date("2026-07-19T00:00:00.000Z"),
        amount: 6,
      }),
    ).rejects.toBeInstanceOf(AppError);

    expect(transactionMock.salesInvoice.update).not.toHaveBeenCalled();
    expect(transactionMock.client.update).not.toHaveBeenCalled();
  });
});
