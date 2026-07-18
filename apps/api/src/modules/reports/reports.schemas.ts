import { z } from "zod";

export const reportQuerySchema = z.object({
  search: z.string().trim().optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional(),
  clientId: z.string().trim().optional(),
  supplierId: z.string().trim().optional(),
  warehouseId: z.string().trim().optional(),
});
