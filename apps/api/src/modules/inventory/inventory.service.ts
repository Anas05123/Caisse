import { Prisma, StockMovementType } from "@prisma/client";

import { badRequest, notFound } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";
import { decimalToNumber } from "../../lib/serialize.js";
import { recordAuditLog, type AuditContext } from "../audit/audit.service.js";

function contains(search?: string) {
  return search ? { contains: search, mode: "insensitive" as const } : undefined;
}

function escapeCsvCell(value: string | number | null | undefined) {
  const raw = value == null ? "" : String(value);
  return `"${raw.replaceAll('"', '""')}"`;
}

function productSelect() {
  return {
    category: true,
    stockLevels: {
      select: {
        quantity: true,
      },
    },
  } satisfies Prisma.ProductInclude;
}

interface ProductRowDto {
  id: string;
  code: string;
  barcode: string | null;
  name: string;
  description: string | null;
  categoryId: string;
  categoryName: string;
  unitLabel: string;
  packagingFormat: string | null;
  purchasePrice: number;
  wholesalePrice: number;
  retailPrice: number | null;
  reorderPoint: number;
  taxRate: number;
  isActive: boolean;
  totalStock: number;
  createdAt: Date;
}

export async function listProducts(search?: string) {
  try {
    if (search?.trim()) {
      const s = search.trim();
      const rows = await prisma.$queryRaw<ProductRowDto[]>`
        SELECT 
          p.id,
          p.code,
          p.barcode,
          p.name,
          p.description,
          p."categoryId",
          c.name AS "categoryName",
          p."unitLabel",
          p."packagingFormat",
          p."purchasePrice"::float8 AS "purchasePrice",
          p."wholesalePrice"::float8 AS "wholesalePrice",
          p."retailPrice"::float8 AS "retailPrice",
          p."reorderPoint"::float8 AS "reorderPoint",
          p."taxRate"::float8 AS "taxRate",
          p."isActive",
          COALESCE(SUM(sl.quantity), 0)::float8 AS "totalStock",
          p."createdAt"
        FROM "Product" p
        JOIN "Category" c ON c.id = p."categoryId"
        LEFT JOIN "StockLevel" sl ON sl."productId" = p.id
        WHERE (
          p.code ILIKE ${'%' + s + '%'} OR
          p.barcode ILIKE ${'%' + s + '%'} OR
          p.name ILIKE ${'%' + s + '%'} OR
          c.name ILIKE ${'%' + s + '%'}
        )
        GROUP BY p.id, c.name
        ORDER BY p."isActive" DESC, p.name ASC
      `;

      return rows.map((r) => ({
        ...r,
        createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : new Date(r.createdAt).toISOString(),
      }));
    }

    const rows = await prisma.$queryRaw<ProductRowDto[]>`
      SELECT 
        p.id,
        p.code,
        p.barcode,
        p.name,
        p.description,
        p."categoryId",
        c.name AS "categoryName",
        p."unitLabel",
        p."packagingFormat",
        p."purchasePrice"::float8 AS "purchasePrice",
        p."wholesalePrice"::float8 AS "wholesalePrice",
        p."retailPrice"::float8 AS "retailPrice",
        p."reorderPoint"::float8 AS "reorderPoint",
        p."taxRate"::float8 AS "taxRate",
        p."isActive",
        COALESCE(SUM(sl.quantity), 0)::float8 AS "totalStock",
        p."createdAt"
      FROM "Product" p
      JOIN "Category" c ON c.id = p."categoryId"
      LEFT JOIN "StockLevel" sl ON sl."productId" = p.id
      GROUP BY p.id, c.name
      ORDER BY p."isActive" DESC, p.name ASC
    `;

    return rows.map((r) => ({
      ...r,
      createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : new Date(r.createdAt).toISOString(),
    }));
  } catch {
    const products = await prisma.product.findMany({
      where: search
        ? {
            OR: [
              { code: contains(search) },
              { barcode: contains(search) },
              { name: contains(search) },
              { category: { name: contains(search) } },
            ],
          }
        : undefined,
      include: productSelect(),
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
    });

    return products.map((product) => ({
      id: product.id,
      code: product.code,
      barcode: product.barcode,
      name: product.name,
      description: product.description,
      categoryId: product.categoryId,
      categoryName: product.category.name,
      unitLabel: product.unitLabel,
      packagingFormat: product.packagingFormat,
      purchasePrice: decimalToNumber(product.purchasePrice),
      wholesalePrice: decimalToNumber(product.wholesalePrice),
      retailPrice: product.retailPrice ? decimalToNumber(product.retailPrice) : null,
      reorderPoint: decimalToNumber(product.reorderPoint),
      taxRate: decimalToNumber(product.taxRate),
      isActive: product.isActive,
      totalStock: product.stockLevels.reduce((sum, level) => sum + decimalToNumber(level.quantity), 0),
      createdAt: product.createdAt.toISOString(),
    }));
  }
}

export async function createProduct(input: {
  code: string;
  barcode?: string | null;
  name: string;
  description?: string | null;
  categoryId: string;
  unitLabel: string;
  packagingFormat?: string | null;
  purchasePrice: number;
  wholesalePrice: number;
  retailPrice?: number | null;
  reorderPoint: number;
  taxRate: number;
  isActive: boolean;
}, ctx?: AuditContext) {
  const category = await prisma.category.findUnique({ where: { id: input.categoryId } });

  if (!category) {
    throw badRequest("Selected category does not exist");
  }

  const product = await prisma.product.create({
    data: {
      ...input,
      barcode: input.barcode || null,
      description: input.description ?? null,
      packagingFormat: input.packagingFormat ?? null,
      retailPrice: input.retailPrice ?? null,
    },
  });

  if (ctx) {
    await recordAuditLog(ctx, {
      action: "PRODUCT_CREATED",
      entityType: "Product",
      entityId: product.id,
      entityLabel: `${product.name} (${product.code})`,
      newValues: {
        code: product.code,
        barcode: product.barcode,
        name: product.name,
        wholesalePrice: decimalToNumber(product.wholesalePrice),
        purchasePrice: decimalToNumber(product.purchasePrice),
        retailPrice: product.retailPrice ? decimalToNumber(product.retailPrice) : null,
      },
      details: `Article créé : ${product.name} (${product.code}) - Prix Vente: ${decimalToNumber(product.wholesalePrice).toFixed(3)} DT`,
    });
  }

  return product;
}

export async function updateProduct(
  id: string,
  input: Parameters<typeof createProduct>[0],
  ctx?: AuditContext,
) {
  const existing = await prisma.product.findUnique({ where: { id } });

  if (!existing) {
    throw notFound("Product not found");
  }

  const updated = await prisma.product.update({
    where: { id },
    data: {
      ...input,
      barcode: input.barcode || null,
      description: input.description ?? null,
      packagingFormat: input.packagingFormat ?? null,
      retailPrice: input.retailPrice ?? null,
    },
  });

  if (ctx) {
    const oldWholesale = decimalToNumber(existing.wholesalePrice);
    const newWholesale = input.wholesalePrice;
    const oldPurchase = decimalToNumber(existing.purchasePrice);
    const newPurchase = input.purchasePrice;

    const isPriceChange = oldWholesale !== newWholesale || oldPurchase !== newPurchase;
    const action = isPriceChange ? "PRODUCT_PRICE_CHANGED" : "PRODUCT_UPDATED";
    const details = isPriceChange
      ? `Prix modifié pour ${existing.name} (${existing.code}) : Vente ${oldWholesale.toFixed(3)} DT -> ${newWholesale.toFixed(3)} DT`
      : `Article mis à jour : ${existing.name} (${existing.code})`;

    await recordAuditLog(ctx, {
      action,
      entityType: "Product",
      entityId: id,
      entityLabel: `${existing.name} (${existing.code})`,
      oldValues: {
        code: existing.code,
        barcode: existing.barcode,
        name: existing.name,
        wholesalePrice: oldWholesale,
        purchasePrice: oldPurchase,
        retailPrice: existing.retailPrice ? decimalToNumber(existing.retailPrice) : null,
        taxRate: decimalToNumber(existing.taxRate),
      },
      newValues: {
        code: input.code,
        barcode: input.barcode ?? null,
        name: input.name,
        wholesalePrice: newWholesale,
        purchasePrice: newPurchase,
        retailPrice: input.retailPrice ?? null,
        taxRate: input.taxRate,
      },
      details,
    });
  }

  return updated;
}

export async function importProducts(rows: Array<{
  code: string;
  barcode?: string | null;
  name: string;
  categoryCode: string;
  categoryName: string;
  purchasePrice: number;
  wholesalePrice: number;
  retailPrice?: number | null;
  taxRate: number;
  reorderPoint: number;
  unitLabel: string;
  packagingFormat?: string | null;
}>) {
  let created = 0;
  let updated = 0;
  const errors: string[] = [];

  await prisma.$transaction(async (transaction) => {
    for (const [index, row] of rows.entries()) {
      try {
        const normalizedCode = row.code.trim().toUpperCase();
        const normalizedBarcode = row.barcode?.trim() ? row.barcode.trim() : null;
        let category = await transaction.category.findFirst({
          where: {
            OR: [
              { code: row.categoryCode.trim().toUpperCase() },
              { name: row.categoryName.trim() },
            ],
          },
        });

        if (!category) {
          category = await transaction.category.create({
            data: {
              code: row.categoryCode.trim().toUpperCase(),
              name: row.categoryName.trim(),
              isActive: true,
            },
          });
        }

        const existing = await transaction.product.findFirst({
          where: {
            OR: [
              { code: normalizedCode },
              ...(normalizedBarcode ? [{ barcode: normalizedBarcode }] : []),
            ],
          },
        });

        const payload = {
          code: normalizedCode,
          barcode: normalizedBarcode,
          name: row.name.trim(),
          categoryId: category.id,
          unitLabel: row.unitLabel.trim(),
          packagingFormat: row.packagingFormat?.trim() || null,
          purchasePrice: row.purchasePrice,
          wholesalePrice: row.wholesalePrice,
          retailPrice: row.retailPrice ?? null,
          reorderPoint: row.reorderPoint,
          taxRate: row.taxRate,
          isActive: true,
        };

        if (existing) {
          await transaction.product.update({
            where: { id: existing.id },
            data: payload,
          });
          updated += 1;
        } else {
          await transaction.product.create({
            data: payload,
          });
          created += 1;
        }
      } catch (error) {
        errors.push(`Row ${index + 1}: ${error instanceof Error ? error.message : "Unknown import error"}`);
      }
    }

    if (errors.length > 0) {
      throw badRequest(errors.join("\n"));
    }
  });

  return {
    imported: created + updated,
    created,
    updated,
    errors,
  };
}

export async function exportProductsCsv() {
  const products = await prisma.product.findMany({
    include: {
      category: true,
    },
    orderBy: [{ code: "asc" }],
  });

  const lines = [
    ["code", "barcode", "designation", "category_code", "category_name", "purchase_price", "sale_price", "retail_price", "tax_rate", "reorder_point", "unit", "packaging"].join(","),
    ...products.map((product) => [
      escapeCsvCell(product.code),
      escapeCsvCell(product.barcode),
      escapeCsvCell(product.name),
      escapeCsvCell(product.category.code),
      escapeCsvCell(product.category.name),
      escapeCsvCell(decimalToNumber(product.purchasePrice)),
      escapeCsvCell(decimalToNumber(product.wholesalePrice)),
      escapeCsvCell(product.retailPrice ? decimalToNumber(product.retailPrice) : ""),
      escapeCsvCell(decimalToNumber(product.taxRate)),
      escapeCsvCell(decimalToNumber(product.reorderPoint)),
      escapeCsvCell(product.unitLabel),
      escapeCsvCell(product.packagingFormat),
    ].join(",")),
  ];

  return lines.join("\n");
}

export async function deleteProduct(id: string) {
  const existing = await prisma.product.findUnique({
    where: { id },
    include: {
      stockLevels: true,
      movements: { select: { id: true } },
    },
  });

  if (!existing) {
    throw notFound("Product not found");
  }

  const totalStock = existing.stockLevels.reduce((sum, level) => sum + decimalToNumber(level.quantity), 0);

  if (totalStock !== 0 || existing.movements.length > 0) {
    throw badRequest("Product has stock history and cannot be deleted");
  }

  await prisma.product.delete({ where: { id } });
}

export async function listStockLevels(filters: {
  search?: string;
  warehouseId?: string;
  productId?: string;
  lowStock?: boolean;
}) {
  const levels = await prisma.stockLevel.findMany({
    where: {
      warehouseId: filters.warehouseId,
      productId: filters.productId,
      product: filters.search
        ? {
            OR: [
              { code: contains(filters.search) },
              { barcode: contains(filters.search) },
              { name: contains(filters.search) },
              { category: { name: contains(filters.search) } },
            ],
          }
        : undefined,
    },
    include: {
      product: {
        include: {
          category: true,
        },
      },
      warehouse: true,
    },
    orderBy: [{ warehouse: { name: "asc" } }, { product: { name: "asc" } }],
  });

  const mapped = levels.map((level) => ({
    id: level.id,
    productId: level.productId,
    productCode: level.product.code,
    productBarcode: level.product.barcode,
    productName: level.product.name,
    categoryName: level.product.category?.name ?? "Non classé",
    unitLabel: level.product.unitLabel,
    purchasePrice: decimalToNumber(level.product.purchasePrice),
    wholesalePrice: decimalToNumber(level.product.wholesalePrice),
    warehouseId: level.warehouseId,
    warehouseCode: level.warehouse.code,
    warehouseName: level.warehouse.name,
    quantity: decimalToNumber(level.quantity),
    reservedQuantity: decimalToNumber(level.reservedQuantity),
    reorderPoint: decimalToNumber(level.product.reorderPoint),
    lastMovementDate: level.updatedAt.toISOString(),
  }));

  return filters.lowStock
    ? mapped.filter((level) => level.quantity <= level.reorderPoint)
    : mapped;
}

export async function listStockMovements(filters: {
  search?: string;
  warehouseId?: string;
  productId?: string;
  limit?: number;
}) {
  const movements = await prisma.stockMovement.findMany({
    where: {
      warehouseId: filters.warehouseId,
      productId: filters.productId,
      product: filters.search
        ? {
            OR: [
              { code: contains(filters.search) },
              { barcode: contains(filters.search) },
              { name: contains(filters.search) },
              { category: { name: contains(filters.search) } },
            ],
          }
        : undefined,
    },
    include: {
      product: {
        include: {
          category: true,
        },
      },
      warehouse: true,
      createdBy: true,
    },
    orderBy: { createdAt: "desc" },
    take: filters.limit ?? 200,
  });

  return movements.map((movement) => ({
    id: movement.id,
    productId: movement.productId,
    productCode: movement.product.code,
    productBarcode: movement.product.barcode,
    productName: movement.product.name,
    categoryName: movement.product.category?.name ?? "Non classé",
    warehouseId: movement.warehouseId,
    warehouseCode: movement.warehouse.code,
    warehouseName: movement.warehouse.name,
    type: movement.type,
    quantity: decimalToNumber(movement.quantity),
    previousQuantity: decimalToNumber(movement.previousQuantity),
    newQuantity: decimalToNumber(movement.newQuantity),
    notes: movement.notes,
    referenceType: movement.referenceType,
    referenceId: movement.referenceId,
    referenceNumber: movement.notes?.startsWith("Transfert") ? movement.referenceId : movement.notes ?? null,
    createdAt: movement.createdAt.toISOString(),
    createdBy: movement.createdBy?.fullName ?? null,
  }));
}

export async function getStockSummary() {
  const products = await prisma.product.findMany({
    where: { isActive: true },
    include: {
      stockLevels: true,
    },
  });

  let totalArticles = products.length;
  let articlesInStock = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;
  let totalStockValue = 0;

  for (const product of products) {
    const totalQty = product.stockLevels.reduce((sum, level) => sum + decimalToNumber(level.quantity), 0);
    const purchasePrice = decimalToNumber(product.purchasePrice);
    const reorderPoint = decimalToNumber(product.reorderPoint);

    totalStockValue += totalQty * purchasePrice;

    if (totalQty > 0) {
      articlesInStock += 1;
      if (totalQty <= reorderPoint) {
        lowStockCount += 1;
      }
    } else {
      outOfStockCount += 1;
    }
  }

  return {
    totalArticles,
    articlesInStock,
    lowStockCount,
    outOfStockCount,
    totalStockValue,
  };
}

export async function createStockMovementBatch(input: {
  movementType: StockMovementType;
  defaultWarehouseId: string;
  referenceNumber?: string | null;
  referenceType?: string | null;
  referenceId?: string | null;
  notes?: string | null;
  movementDate?: string;
  createdById?: string | null;
  lines: Array<{
    productId: string;
    warehouseId?: string;
    quantity: number;
    notes?: string | null;
    unitPrice?: number;
  }>;
}) {
  if (input.lines.length === 0) {
    throw badRequest("Le mouvement doit contenir au moins une ligne d'article");
  }

  const isIncoming = [
    "OPENING_BALANCE",
    "PURCHASE_IN",
    "RETURN_IN",
    "TRANSFER_IN",
    "ADJUSTMENT_IN",
  ].includes(input.movementType);

  return prisma.$transaction(async (transaction) => {
    const results = [];

    for (const line of input.lines) {
      if (line.quantity <= 0) {
        throw badRequest("La quantité doit être supérieure à zéro");
      }

      const warehouseId = line.warehouseId || input.defaultWarehouseId;
      const quantityDelta = isIncoming ? line.quantity : -line.quantity;

      const movementResult = await applyStockDeltaTransaction(transaction, {
        productId: line.productId,
        warehouseId,
        quantityDelta,
        type: input.movementType,
        notes: line.notes || input.notes || (input.referenceNumber ? `Réf: ${input.referenceNumber}` : null),
        referenceType: input.referenceType || (input.referenceNumber ? "STOCK_MOVEMENT" : null),
        referenceId: input.referenceId || input.referenceNumber || null,
        createdById: input.createdById ?? null,
      });

      results.push(movementResult);
    }

    return results;
  });
}

export async function createStockTransfer(input: {
  sourceWarehouseId: string;
  destinationWarehouseId: string;
  transferNumber?: string | null;
  notes?: string | null;
  transferDate?: string;
  createdById?: string | null;
  lines: Array<{
    productId: string;
    quantity: number;
    notes?: string | null;
  }>;
}) {
  if (input.sourceWarehouseId === input.destinationWarehouseId) {
    throw badRequest("Le dépôt source et le dépôt destination doivent être différents");
  }

  if (input.lines.length === 0) {
    throw badRequest("Le transfert doit contenir au moins une ligne d'article");
  }

  const sourceWarehouse = await prisma.warehouse.findUnique({ where: { id: input.sourceWarehouseId } });
  const destinationWarehouse = await prisma.warehouse.findUnique({ where: { id: input.destinationWarehouseId } });

  if (!sourceWarehouse || !destinationWarehouse) {
    throw badRequest("Dépôt source ou destination introuvable");
  }

  const transferRef = input.transferNumber || `TR-${Date.now().toString().slice(-6)}`;

  return prisma.$transaction(async (transaction) => {
    const results = [];

    for (const line of input.lines) {
      if (line.quantity <= 0) {
        throw badRequest("La quantité à transférer doit être supérieure à zéro");
      }

      // 1. OUT from source
      const outResult = await applyStockDeltaTransaction(transaction, {
        productId: line.productId,
        warehouseId: input.sourceWarehouseId,
        quantityDelta: -line.quantity,
        type: "TRANSFER_OUT",
        notes: `Transfert vers ${destinationWarehouse.name} (${transferRef})${line.notes ? ` - ${line.notes}` : ""}`,
        referenceType: "STOCK_TRANSFER",
        referenceId: transferRef,
        createdById: input.createdById ?? null,
      });

      // 2. IN to destination
      const inResult = await applyStockDeltaTransaction(transaction, {
        productId: line.productId,
        warehouseId: input.destinationWarehouseId,
        quantityDelta: line.quantity,
        type: "TRANSFER_IN",
        notes: `Transfert depuis ${sourceWarehouse.name} (${transferRef})${line.notes ? ` - ${line.notes}` : ""}`,
        referenceType: "STOCK_TRANSFER",
        referenceId: transferRef,
        createdById: input.createdById ?? null,
      });

      results.push({ out: outResult, in: inResult });
    }

    return {
      transferNumber: transferRef,
      sourceWarehouseName: sourceWarehouse.name,
      destinationWarehouseName: destinationWarehouse.name,
      itemsTransferred: results.length,
      movements: results,
    };
  });
}

export async function createInventoryAdjustmentSession(input: {
  warehouseId: string;
  sessionNumber?: string | null;
  notes?: string | null;
  sessionDate?: string;
  createdById?: string | null;
  lines: Array<{
    productId: string;
    warehouseId: string;
    countedQuantity: number;
    systemQuantity: number;
    reason?: string | null;
  }>;
}) {
  if (input.lines.length === 0) {
    throw badRequest("La session d'inventaire doit contenir au moins une ligne");
  }

  const sessionRef = input.sessionNumber || `INV-${Date.now().toString().slice(-6)}`;

  return prisma.$transaction(async (transaction) => {
    const adjustedLines = [];

    for (const line of input.lines) {
      const delta = line.countedQuantity - line.systemQuantity;

      if (delta === 0) {
        continue; // No stock difference, no movement needed
      }

      const movementType: StockMovementType = delta > 0 ? "ADJUSTMENT_IN" : "ADJUSTMENT_OUT";

      const result = await applyStockDeltaTransaction(transaction, {
        productId: line.productId,
        warehouseId: line.warehouseId || input.warehouseId,
        quantityDelta: delta,
        type: movementType,
        notes: `Inventaire ${sessionRef}: ${line.reason || (delta > 0 ? "Surplus inventaire" : "Perte / Écart inventaire")}`,
        referenceType: "INVENTORY_SESSION",
        referenceId: sessionRef,
        createdById: input.createdById ?? null,
      });

      adjustedLines.push(result);
    }

    return {
      sessionNumber: sessionRef,
      adjustedCount: adjustedLines.length,
      lines: adjustedLines,
    };
  });
}

export async function adjustStock(input: {
  productId: string;
  warehouseId: string;
  quantityDelta: number;
  type: StockMovementType;
  notes?: string | null;
  referenceType?: string | null;
  referenceId?: string | null;
  createdById?: string | null;
}) {
  if (input.quantityDelta === 0) {
    throw badRequest("Quantity delta cannot be zero");
  }

  return prisma.$transaction(async (transaction) => {
    return applyStockDeltaTransaction(transaction, input);
  });
}

export async function applyStockDeltaTransaction(
  transaction: Prisma.TransactionClient,
  input: {
    productId: string;
    warehouseId: string;
    quantityDelta: number;
    type: StockMovementType;
    notes?: string | null;
    referenceType?: string | null;
    referenceId?: string | null;
    createdById?: string | null;
  },
) {
  if (input.quantityDelta === 0) {
    throw badRequest("Quantity delta cannot be zero");
  }

  const product = await transaction.product.findUnique({ where: { id: input.productId } });
  const warehouse = await transaction.warehouse.findUnique({ where: { id: input.warehouseId } });

  if (!product) {
    throw notFound("Product not found");
  }

  if (!warehouse) {
    throw notFound("Warehouse not found");
  }

  await transaction.stockLevel.upsert({
    where: {
      productId_warehouseId: {
        productId: input.productId,
        warehouseId: input.warehouseId,
      },
    },
    create: {
      productId: input.productId,
      warehouseId: input.warehouseId,
      quantity: 0,
      reservedQuantity: 0,
    },
    update: {},
  });

  const lockedRows = await transaction.$queryRaw<Array<{ id: string; quantity: Prisma.Decimal }>>`
    SELECT "id", "quantity"
    FROM "StockLevel"
    WHERE "productId" = ${input.productId}
      AND "warehouseId" = ${input.warehouseId}
    FOR UPDATE
  `;

  const lockedRow = lockedRows[0];

  if (!lockedRow) {
    throw notFound("Stock level not found");
  }

  const previousQuantity = decimalToNumber(lockedRow.quantity);
  const nextQuantity = previousQuantity + input.quantityDelta;

  if (nextQuantity < 0) {
    throw badRequest("Stock cannot go negative");
  }

  const stockLevel = await transaction.stockLevel.update({
    where: { id: lockedRow.id },
    data: {
      quantity: nextQuantity,
    },
  });

  const movement = await transaction.stockMovement.create({
    data: {
      productId: input.productId,
      warehouseId: input.warehouseId,
      createdById: input.createdById ?? null,
      type: input.type,
      quantity: Math.abs(input.quantityDelta),
      previousQuantity,
      newQuantity: nextQuantity,
      notes: input.notes ?? null,
      referenceType: input.referenceType ?? null,
      referenceId: input.referenceId ?? null,
    },
    include: {
      product: true,
      warehouse: true,
      createdBy: true,
    },
  });

  return {
    stockLevel: {
      id: stockLevel.id,
      productId: stockLevel.productId,
      productCode: product.code,
      productName: product.name,
      warehouseId: stockLevel.warehouseId,
      warehouseCode: warehouse.code,
      warehouseName: warehouse.name,
      quantity: decimalToNumber(stockLevel.quantity),
      reservedQuantity: decimalToNumber(stockLevel.reservedQuantity),
      reorderPoint: decimalToNumber(product.reorderPoint),
    },
    movement: {
      id: movement.id,
      productId: movement.productId,
      productName: movement.product.name,
      warehouseId: movement.warehouseId,
      warehouseName: movement.warehouse.name,
      type: movement.type,
      quantity: decimalToNumber(movement.quantity),
      previousQuantity: decimalToNumber(movement.previousQuantity),
      newQuantity: decimalToNumber(movement.newQuantity),
      notes: movement.notes,
      referenceType: movement.referenceType,
      referenceId: movement.referenceId,
      createdAt: movement.createdAt.toISOString(),
      createdBy: movement.createdBy?.fullName ?? null,
    },
  };
}

export async function countActiveProducts(): Promise<number> {
  return prisma.product.count({ where: { isActive: true } });
}
