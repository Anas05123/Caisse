import { Router } from "express";
import { asyncHandler, notFound } from "../lib/errors.js";
import { getAuditLogById, listAuditLogs } from "../modules/audit/audit.service.js";

export const auditRouter = Router();

auditRouter.get(
  "/audit-logs",
  asyncHandler(async (req, res) => {
    const result = await listAuditLogs({
      page: req.query.page ? Number(req.query.page) : 1,
      pageSize: req.query.pageSize ? Number(req.query.pageSize) : 30,
      search: typeof req.query.search === "string" ? req.query.search : undefined,
      action: typeof req.query.action === "string" ? req.query.action : undefined,
      entityType: typeof req.query.entityType === "string" ? req.query.entityType : undefined,
      userId: typeof req.query.userId === "string" ? req.query.userId : undefined,
      clientHost: typeof req.query.clientHost === "string" ? req.query.clientHost : undefined,
      dateFrom: typeof req.query.dateFrom === "string" ? req.query.dateFrom : undefined,
      dateTo: typeof req.query.dateTo === "string" ? req.query.dateTo : undefined,
    });

    res.json(result);
  }),
);

auditRouter.get(
  "/audit-logs/:id",
  asyncHandler(async (req, res) => {
    const log = await getAuditLogById(String(req.params.id));
    if (!log) {
      throw notFound("Audit log entry not found");
    }
    res.json(log);
  }),
);
