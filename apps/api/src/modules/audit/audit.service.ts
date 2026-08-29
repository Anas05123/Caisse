import type { Request } from "express";
import { prisma } from "../../lib/prisma.js";

export interface AuditContext {
  userId?: string | null;
  userFullName?: string | null;
  userEmail?: string | null;
  clientIp?: string | null;
  clientHost?: string | null;
}

export function extractAuditContext(req: Request): AuditContext {
  const user = (req as unknown as { user?: { id: string; fullName: string; email: string } }).user;
  const clientHost =
    (req.headers["x-client-hostname"] as string) ||
    (req.headers["x-client-pc"] as string) ||
    (req.headers["x-workstation-name"] as string) ||
    null;

  const rawIp = req.ip || req.socket.remoteAddress || "127.0.0.1";
  const cleanIp = rawIp.replace(/^.*:/, "") === "1" ? "127.0.0.1" : rawIp.replace(/^.*:/, "");

  return {
    userId: user?.id ?? null,
    userFullName: user?.fullName ?? (req.headers["x-client-user"] as string) ?? "System",
    userEmail: user?.email ?? null,
    clientIp: cleanIp,
    clientHost: clientHost ?? (cleanIp === "127.0.0.1" ? "SERVEUR-LOCAL" : cleanIp),
  };
}

export interface RecordAuditParams {
  action: string;
  entityType: string;
  entityId?: string | null;
  entityLabel?: string | null;
  oldValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
  details?: string | null;
}

export async function recordAuditLog(ctx: AuditContext, params: RecordAuditParams) {
  try {
    return await prisma.auditLog.create({
      data: {
        userId: ctx.userId ?? null,
        userFullName: ctx.userFullName ?? "System",
        userEmail: ctx.userEmail ?? null,
        clientIp: ctx.clientIp ?? null,
        clientHost: ctx.clientHost ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        entityLabel: params.entityLabel ?? null,
        oldValues: params.oldValues ? JSON.parse(JSON.stringify(params.oldValues)) : undefined,
        newValues: params.newValues ? JSON.parse(JSON.stringify(params.newValues)) : undefined,
        details: params.details ?? null,
      },
    });
  } catch (error) {
    console.error("[AuditLog] Failed to write audit entry:", error);
    return null;
  }
}

export interface ListAuditLogsQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  action?: string;
  entityType?: string;
  userId?: string;
  clientHost?: string;
  dateFrom?: string;
  dateTo?: string;
}

export async function listAuditLogs(query: ListAuditLogsQuery) {
  const page = Math.max(1, Number(query.page || 1));
  const pageSize = Math.min(100, Math.max(10, Number(query.pageSize || 30)));
  const skip = (page - 1) * pageSize;

  const where: Record<string, unknown> = {};

  if (query.action && query.action !== "ALL") {
    where.action = query.action;
  }

  if (query.entityType && query.entityType !== "ALL") {
    where.entityType = query.entityType;
  }

  if (query.userId) {
    where.userId = query.userId;
  }

  if (query.clientHost) {
    where.clientHost = { contains: query.clientHost, mode: "insensitive" };
  }

  if (query.dateFrom || query.dateTo) {
    const createdAt: { gte?: Date; lte?: Date } = {};
    if (query.dateFrom) createdAt.gte = new Date(query.dateFrom);
    if (query.dateTo) {
      const to = new Date(query.dateTo);
      to.setHours(23, 59, 59, 999);
      createdAt.lte = to;
    }
    where.createdAt = createdAt;
  }

  if (query.search?.trim()) {
    const s = query.search.trim();
    where.OR = [
      { userFullName: { contains: s, mode: "insensitive" } },
      { entityLabel: { contains: s, mode: "insensitive" } },
      { details: { contains: s, mode: "insensitive" } },
      { clientHost: { contains: s, mode: "insensitive" } },
      { clientIp: { contains: s, mode: "insensitive" } },
      { action: { contains: s, mode: "insensitive" } },
    ];
  }

  const [total, items] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: pageSize,
    }),
  ]);

  return {
    items: items.map((item) => ({
      id: item.id,
      userId: item.userId,
      userFullName: item.userFullName,
      userEmail: item.userEmail,
      clientIp: item.clientIp,
      clientHost: item.clientHost,
      action: item.action,
      entityType: item.entityType,
      entityId: item.entityId,
      entityLabel: item.entityLabel,
      oldValues: item.oldValues,
      newValues: item.newValues,
      details: item.details,
      createdAt: item.createdAt.toISOString(),
    })),
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    },
  };
}

export async function getAuditLogById(id: string) {
  const log = await prisma.auditLog.findUnique({ where: { id } });
  if (!log) return null;

  return {
    id: log.id,
    userId: log.userId,
    userFullName: log.userFullName,
    userEmail: log.userEmail,
    clientIp: log.clientIp,
    clientHost: log.clientHost,
    action: log.action,
    entityType: log.entityType,
    entityId: log.entityId,
    entityLabel: log.entityLabel,
    oldValues: log.oldValues,
    newValues: log.newValues,
    details: log.details,
    createdAt: log.createdAt.toISOString(),
  };
}
