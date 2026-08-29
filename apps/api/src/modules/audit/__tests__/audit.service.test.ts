import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    auditLog: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      count: vi.fn(),
    },
  },
}));

vi.mock("../../../lib/prisma.js", () => ({
  prisma: prismaMock,
}));

import { extractAuditContext, getAuditLogById, listAuditLogs, recordAuditLog } from "../audit.service.js";

describe("audit.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("extractAuditContext", () => {
    it("extracts user, IP and client workstation hostname from request headers", () => {
      const req = {
        headers: {
          "x-client-hostname": "PC-CAISSE-1",
          "x-client-user": "Anas",
        },
        ip: "192.168.1.55",
        socket: {},
        user: {
          id: "user-1",
          fullName: "Admin Anas",
          email: "admin@grossiste.local",
        },
      } as any;

      const ctx = extractAuditContext(req);

      expect(ctx).toEqual({
        userId: "user-1",
        userFullName: "Admin Anas",
        userEmail: "admin@grossiste.local",
        clientIp: "192.168.1.55",
        clientHost: "PC-CAISSE-1",
      });
    });
  });

  describe("recordAuditLog", () => {
    it("creates an audit log entry with diff and PC details", async () => {
      const dummyEntry = {
        id: "audit-1",
        userId: "user-1",
        userFullName: "Admin Anas",
        userEmail: "admin@grossiste.local",
        clientIp: "192.168.1.55",
        clientHost: "PC-CAISSE-1",
        action: "PRODUCT_PRICE_CHANGED",
        entityType: "Product",
        entityId: "prod-1",
        entityLabel: "Papier A4 Selecta (REF-001)",
        oldValues: { wholesalePrice: 12.0 },
        newValues: { wholesalePrice: 14.0 },
        details: "Prix modifié: 12.000 DT -> 14.000 DT",
        createdAt: new Date("2026-08-17T03:20:00.000Z"),
      };

      prismaMock.auditLog.create.mockResolvedValue(dummyEntry);

      const result = await recordAuditLog(
        {
          userId: "user-1",
          userFullName: "Admin Anas",
          userEmail: "admin@grossiste.local",
          clientIp: "192.168.1.55",
          clientHost: "PC-CAISSE-1",
        },
        {
          action: "PRODUCT_PRICE_CHANGED",
          entityType: "Product",
          entityId: "prod-1",
          entityLabel: "Papier A4 Selecta (REF-001)",
          oldValues: { wholesalePrice: 12.0 },
          newValues: { wholesalePrice: 14.0 },
          details: "Prix modifié: 12.000 DT -> 14.000 DT",
        },
      );

      expect(prismaMock.auditLog.create).toHaveBeenCalledTimes(1);
      expect(result?.action).toBe("PRODUCT_PRICE_CHANGED");
      expect(result?.clientHost).toBe("PC-CAISSE-1");
    });
  });

  describe("listAuditLogs", () => {
    it("returns paginated audit logs with total count", async () => {
      prismaMock.auditLog.count.mockResolvedValue(1);
      prismaMock.auditLog.findMany.mockResolvedValue([
        {
          id: "audit-1",
          userId: "user-1",
          userFullName: "Admin Anas",
          userEmail: "admin@grossiste.local",
          clientIp: "192.168.1.55",
          clientHost: "PC-CAISSE-1",
          action: "PRODUCT_PRICE_CHANGED",
          entityType: "Product",
          entityId: "prod-1",
          entityLabel: "Papier A4 Selecta (REF-001)",
          oldValues: { wholesalePrice: 12.0 },
          newValues: { wholesalePrice: 14.0 },
          details: "Prix modifié: 12.000 DT -> 14.000 DT",
          createdAt: new Date("2026-08-17T03:20:00.000Z"),
        },
      ]);

      const result = await listAuditLogs({ page: 1, pageSize: 10, action: "PRODUCT_PRICE_CHANGED" });

      expect(result.pagination.total).toBe(1);
      expect(result.items).toHaveLength(1);
      expect(result.items[0].action).toBe("PRODUCT_PRICE_CHANGED");
      expect(result.items[0].clientHost).toBe("PC-CAISSE-1");
    });
  });
});
