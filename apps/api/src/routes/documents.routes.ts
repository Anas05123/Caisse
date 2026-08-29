import { Router, type RequestHandler } from "express";
import type { BusinessDocumentType } from "@prisma/client";

import { asyncHandler, notFound } from "../lib/errors.js";
import { parseBody, parseQuery } from "../lib/http.js";
import { prisma } from "../lib/prisma.js";
import { createBusinessDocumentPdf } from "../lib/reporting.js";
import type { AuthenticatedRequest } from "../modules/auth/auth.types.js";
import { requireAnyPermission, requireAuth, requirePermission } from "../modules/auth/auth.middleware.js";
import { extractAuditContext } from "../modules/audit/audit.service.js";
import {
  accountLedgerQuerySchema,
  businessDocumentInputSchema,
  businessDocumentListQuerySchema,
  deliveryNoteRegistryQuerySchema,
  generateDocumentSchema,
} from "../modules/documents/documents.schemas.js";
import {
  cancelBusinessDocument,
  createBusinessDocument,
  deleteBusinessDocument,
  generateBusinessDocument,
  getBusinessDocumentById,
  listAccountLedgerEntries,
  listBusinessDocuments,
  listDeliveryNoteRegistry,
  updateBusinessDocument,
  validateBusinessDocument,
} from "../modules/documents/documents.service.js";

export const documentsRouter = Router();

function documentPermissionForType(type: BusinessDocumentType) {
  return ["SUPPLIER_ORDER", "GOODS_RECEIPT", "SUPPLIER_INVOICE"].includes(type)
    ? "purchases.manage"
    : "sales.manage";
}

function requireBusinessDocumentBodyPermission(): RequestHandler {
  return (request, response, next) => {
    const type = request.body?.type as BusinessDocumentType | undefined;

    if (!type) {
      next();
      return;
    }

    requirePermission(documentPermissionForType(type))(request, response, next);
  };
}

function requireExistingDocumentPermission(): RequestHandler {
  return async (request, response, next) => {
    try {
      const document = await prisma.businessDocument.findUnique({
        where: { id: String(request.params.id) },
        select: { type: true },
      });

      if (!document) {
        next(notFound("Document not found"));
        return;
      }

      requirePermission(documentPermissionForType(document.type))(request, response, next);
    } catch (error) {
      next(error);
    }
  };
}

function requireGeneratedDocumentPermissions(): RequestHandler {
  return async (request, response, next) => {
    try {
      const source = await prisma.businessDocument.findUnique({
        where: { id: String(request.params.id) },
        select: { type: true },
      });

      if (!source) {
        next(notFound("Document not found"));
        return;
      }

      const targetType = request.body?.targetType as BusinessDocumentType | undefined;
      const requiredPermissions = new Set<string>([documentPermissionForType(source.type)]);

      if (targetType) {
        requiredPermissions.add(documentPermissionForType(targetType));
      }

      requireAnyPermission([...requiredPermissions])(request, response, next);
    } catch (error) {
      next(error);
    }
  };
}

documentsRouter.get(
  "/business-documents",
  requireAuth,
  requireAnyPermission(["sales.manage", "purchases.manage"]),
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, businessDocumentListQuerySchema);
    response.json(await listBusinessDocuments(query));
  }),
);

documentsRouter.get(
  "/business-documents/delivery-notes/registry",
  requireAuth,
  requirePermission("sales.manage"),
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, deliveryNoteRegistryQuerySchema);
    response.json(await listDeliveryNoteRegistry(query));
  }),
);

documentsRouter.get(
  "/business-documents/:id",
  requireAuth,
  requireExistingDocumentPermission(),
  asyncHandler(async (request, response) => {
    response.json(await getBusinessDocumentById(String(request.params.id)));
  }),
);

documentsRouter.get(
  "/business-documents/:id/pdf",
  requireAuth,
  requireExistingDocumentPermission(),
  asyncHandler(async (request, response) => {
    const pdf = await createBusinessDocumentPdf(String(request.params.id));
    response.setHeader("Content-Type", "application/pdf");
    response.setHeader("Content-Disposition", `attachment; filename="business-document-${String(request.params.id)}.pdf"`);
    response.send(pdf);
  }),
);

documentsRouter.post(
  "/business-documents",
  requireAuth,
  requireBusinessDocumentBodyPermission(),
  asyncHandler(async (request, response) => {
    const input = parseBody(request, businessDocumentInputSchema);
    response.status(201).json(
      await createBusinessDocument({
        ...input,
        createdById: (request as AuthenticatedRequest).auth?.user.id ?? null,
      }),
    );
  }),
);

documentsRouter.put(
  "/business-documents/:id",
  requireAuth,
  requireExistingDocumentPermission(),
  asyncHandler(async (request, response) => {
    const input = parseBody(request, businessDocumentInputSchema);
    response.json(
      await updateBusinessDocument(String(request.params.id), {
        ...input,
        createdById: (request as AuthenticatedRequest).auth?.user.id ?? null,
      }),
    );
  }),
);

documentsRouter.post(
  "/business-documents/:id/validate",
  requireAuth,
  requireExistingDocumentPermission(),
  asyncHandler(async (request, response) => {
    response.json(
      await validateBusinessDocument(
        String(request.params.id),
        (request as AuthenticatedRequest).auth?.user.id ?? null,
        extractAuditContext(request),
      ),
    );
  }),
);

documentsRouter.post(
  "/business-documents/:id/cancel",
  requireAuth,
  requireExistingDocumentPermission(),
  asyncHandler(async (request, response) => {
    response.json(await cancelBusinessDocument(String(request.params.id), extractAuditContext(request)));
  }),
);

documentsRouter.delete(
  "/business-documents/:id",
  requireAuth,
  requireExistingDocumentPermission(),
  asyncHandler(async (request, response) => {
    await deleteBusinessDocument(String(request.params.id));
    response.status(204).send();
  }),
);

documentsRouter.post(
  "/business-documents/:id/generate",
  requireAuth,
  requireGeneratedDocumentPermissions(),
  asyncHandler(async (request, response) => {
    const input = parseBody(request, generateDocumentSchema);
    response.status(201).json(
      await generateBusinessDocument(
        String(request.params.id),
        input.targetType,
        (request as AuthenticatedRequest).auth?.user.id ?? null,
      ),
    );
  }),
);

documentsRouter.get(
  "/account-ledger",
  requireAuth,
  requirePermission("accounting.view"),
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, accountLedgerQuerySchema);
    response.json(await listAccountLedgerEntries(query));
  }),
);
