import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { createEInvoicingRouter } from "../modules/einvoicing/einvoicing.routes.js";

export const einvoicingRouter: Router = createEInvoicingRouter(prisma);