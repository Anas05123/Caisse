import { Router } from "express";

import { asyncHandler } from "../lib/errors.js";
import { parseBody, parseQuery } from "../lib/http.js";
import { createBusinessDocumentPdf } from "../lib/reporting.js";
import type { AuthenticatedRequest } from "../modules/auth/auth.types.js";
import { requireAuth } from "../modules/auth/auth.middleware.js";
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

documentsRouter.get(
  "/business-documents",
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, businessDocumentListQuerySchema);
    response.json(await listBusinessDocuments(query));
  }),
);

documentsRouter.get(
  "/business-documents/delivery-notes/registry",
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, deliveryNoteRegistryQuerySchema);
    response.json(await listDeliveryNoteRegistry(query));
  }),
);

documentsRouter.get(
  "/business-documents/:id",
  asyncHandler(async (request, response) => {
    response.json(await getBusinessDocumentById(String(request.params.id)));
  }),
);

documentsRouter.get(
  "/business-documents/:id/pdf",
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
  asyncHandler(async (request, response) => {
    response.json(
      await validateBusinessDocument(
        String(request.params.id),
        (request as AuthenticatedRequest).auth?.user.id ?? null,
      ),
    );
  }),
);

documentsRouter.post(
  "/business-documents/:id/cancel",
  requireAuth,
  asyncHandler(async (request, response) => {
    response.json(await cancelBusinessDocument(String(request.params.id)));
  }),
);

documentsRouter.delete(
  "/business-documents/:id",
  requireAuth,
  asyncHandler(async (request, response) => {
    await deleteBusinessDocument(String(request.params.id));
    response.status(204).send();
  }),
);

documentsRouter.post(
  "/business-documents/:id/generate",
  requireAuth,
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
  asyncHandler(async (request, response) => {
    const query = parseQuery(request, accountLedgerQuerySchema);
    response.json(await listAccountLedgerEntries(query));
  }),
);
