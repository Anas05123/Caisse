import { describe, expect, it, vi } from "vitest";

import { AppError } from "../../../lib/errors.js";
import { applyStockDeltaTransaction } from "../inventory.service.js";

describe("inventory.service stock locking flow", () => {
  it("updates stock from the locked row state and records a movement", async () => {
    const transactionMock: any = {
      product: {
        findUnique: vi.fn().mockResolvedValue({
          id: "prod-1",
          code: "PEN-001",
          name: "Pen",
          reorderPoint: 3,
        }),
      },
      warehouse: {
        findUnique: vi.fn().mockResolvedValue({
          id: "wh-1",
          code: "DEP-1",
          name: "Main Warehouse",
        }),
      },
      stockLevel: {
        upsert: vi.fn().mockResolvedValue({}),
        update: vi.fn().mockResolvedValue({
          id: "stock-1",
          productId: "prod-1",
          warehouseId: "wh-1",
          quantity: 3,
          reservedQuantity: 0,
        }),
      },
      $queryRaw: vi.fn().mockResolvedValue([
        {
          id: "stock-1",
          quantity: 5,
        },
      ]),
      stockMovement: {
        create: vi.fn().mockResolvedValue({
          id: "move-1",
          productId: "prod-1",
          warehouseId: "wh-1",
          type: "SALE_OUT",
          quantity: 2,
          previousQuantity: 5,
          newQuantity: 3,
          notes: "DELIVERY_NOTE BL00001/2026",
          referenceType: "BUSINESS_DOCUMENT",
          referenceId: "doc-1",
          createdAt: new Date("2026-07-19T00:00:00.000Z"),
          product: { name: "Pen" },
          warehouse: { name: "Main Warehouse" },
          createdBy: null,
        }),
      },
    };

    const result = await applyStockDeltaTransaction(transactionMock, {
      productId: "prod-1",
      warehouseId: "wh-1",
      quantityDelta: -2,
      type: "SALE_OUT",
      referenceType: "BUSINESS_DOCUMENT",
      referenceId: "doc-1",
    });

    expect(transactionMock.$queryRaw).toHaveBeenCalledTimes(1);
    expect(transactionMock.stockLevel.update).toHaveBeenCalledWith({
      where: { id: "stock-1" },
      data: { quantity: 3 },
    });
    expect(result.stockLevel.quantity).toBe(3);
    expect(result.movement.previousQuantity).toBe(5);
    expect(result.movement.newQuantity).toBe(3);
  });

  it("rejects movements that would make stock negative", async () => {
    const transactionMock: any = {
      product: {
        findUnique: vi.fn().mockResolvedValue({
          id: "prod-1",
          code: "PEN-001",
          name: "Pen",
          reorderPoint: 3,
        }),
      },
      warehouse: {
        findUnique: vi.fn().mockResolvedValue({
          id: "wh-1",
          code: "DEP-1",
          name: "Main Warehouse",
        }),
      },
      stockLevel: {
        upsert: vi.fn().mockResolvedValue({}),
      },
      $queryRaw: vi.fn().mockResolvedValue([
        {
          id: "stock-1",
          quantity: 1,
        },
      ]),
      stockMovement: {
        create: vi.fn(),
      },
    };

    await expect(
      applyStockDeltaTransaction(transactionMock, {
        productId: "prod-1",
        warehouseId: "wh-1",
        quantityDelta: -2,
        type: "SALE_OUT",
      }),
    ).rejects.toBeInstanceOf(AppError);

    expect(transactionMock.stockMovement.create).not.toHaveBeenCalled();
  });
});
