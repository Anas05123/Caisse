import { Router, Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { EInvoicingService } from "./einvoicing.service.js";

export function createEInvoicingRouter(prisma: PrismaClient): Router {
  const router = Router();
  const service = new EInvoicingService(prisma);

  // Get e-invoice status & audit trail by documentId
  router.get("/:documentId", async (req: Request, res: Response) => {
    try {
      const documentId = Array.isArray(req.params.documentId) ? req.params.documentId[0] : req.params.documentId;
      const record = await service.getEInvoiceByDocument(documentId);
      if (!record) {
        return res.status(404).json({ error: "Aucun enregistrement e-facture trouvé pour ce document." });
      }
      res.json(record);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : "Erreur serveur" });
    }
  });

  // Manually trigger or retry e-invoice generation & submission
  router.post("/:documentId/generate", async (req: Request, res: Response) => {
    try {
      const documentId = Array.isArray(req.params.documentId) ? req.params.documentId[0] : req.params.documentId;
      const record = await service.generateAndQueueEInvoice(documentId);
      res.json(record);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : "Erreur génération e-facture" });
    }
  });

  // Download raw or signed TEIF XML
  router.get("/:documentId/xml", async (req: Request, res: Response) => {
    try {
      const documentId = Array.isArray(req.params.documentId) ? req.params.documentId[0] : req.params.documentId;
      const record = await service.getEInvoiceByDocument(documentId);
      if (!record || !record.rawXml) {
        return res.status(404).json({ error: "Fichier XML introuvable" });
      }
      res.setHeader("Content-Type", "application/xml");
      res.setHeader("Content-Disposition", `attachment; filename="TEIF-${documentId}.xml"`);
      res.send(record.signedXml || record.rawXml);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : "Erreur téléchargement XML" });
    }
  });

  // Compliance dashboard summary
  router.get("/summary/stats", async (_req: Request, res: Response) => {
    try {
      const summary = await service.getComplianceSummary();
      res.json(summary);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : "Erreur statistiques e-facture" });
    }
  });

  return router;
}