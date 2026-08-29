import { prisma } from "../../lib/prisma.js";
import { countActiveProducts, listStockLevels } from "../inventory/inventory.service.js";
import { countActivePartners } from "../partners/partners.service.js";

type DashboardDocumentStatusKey = "draft" | "validated" | "cancelled";

export async function getDashboardSummary() {
  const [
    clientCount,
    supplierCount,
    productCount,
    pendingDeliveryCount,
    draftDocumentCount,
    documentStatusGroups,
    recentDocumentsRaw,
    lowStock,
  ] = await Promise.all([
    countActivePartners("CLIENT"),
    countActivePartners("SUPPLIER"),
    countActiveProducts(),
    prisma.salesInvoice.count({
      where: {
        status: "POSTED",
        deliveryStatus: { in: ["PENDING", "PARTIAL"] },
      },
    }),
    prisma.businessDocument.count({ where: { status: "DRAFT" } }),
    prisma.businessDocument.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    prisma.businessDocument.findMany({
      select: {
        id: true,
        documentNumber: true,
        type: true,
        status: true,
        issueDate: true,
        client: { select: { companyName: true } },
        supplier: { select: { companyName: true } },
        warehouse: { select: { name: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 8,
    }),
    listStockLevels({ lowStock: true }),
  ]);

  const documentStatusSummary = documentStatusGroups.reduce(
    (summary, group) => ({
      ...summary,
      [group.status.toLowerCase()]: group._count._all,
    }),
    { draft: 0, validated: 0, cancelled: 0 } as Record<DashboardDocumentStatusKey, number>,
  );

  const recentDocuments = recentDocumentsRaw.map((document) => ({
    id: document.id,
    documentNumber: document.documentNumber,
    type: document.type,
    status: document.status,
    issueDate: document.issueDate.toISOString(),
    partyName: document.client?.companyName ?? document.supplier?.companyName ?? null,
    warehouseName: document.warehouse?.name ?? null,
  }));

  return {
    metrics: [
      {
        key: "products",
        label: "Articles",
        value: productCount.toString(),
        detail: "Articles actifs dans le catalogue",
        trend: "stable" as const,
      },
      {
        key: "clients",
        label: "Clients",
        value: clientCount.toString(),
        detail: "Comptes clients actifs",
        trend: "stable" as const,
      },
      {
        key: "suppliers",
        label: "Fournisseurs",
        value: supplierCount.toString(),
        detail: "Fournisseurs actifs",
        trend: "stable" as const,
      },
      {
        key: "lowStock",
        label: "Stock faible",
        value: lowStock.length.toString(),
        detail: "Articles sous seuil minimum",
        trend: lowStock.length > 0 ? ("down" as const) : ("up" as const),
      },
      {
        key: "pendingDelivery",
        label: "BL en attente",
        value: pendingDeliveryCount.toString(),
        detail: "Factures vente a livrer",
        trend: pendingDeliveryCount > 0 ? ("down" as const) : ("up" as const),
      },
      {
        key: "documentsToProcess",
        label: "Documents a traiter",
        value: draftDocumentCount.toString(),
        detail: "Documents en brouillon",
        trend: draftDocumentCount > 0 ? ("down" as const) : ("up" as const),
      },
    ],
    lowStock,
    recentDocuments,
    documentStatusSummary,
  };
}
