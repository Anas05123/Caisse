import type { Request } from "express";
import { z } from "zod";

export function parseQuery<T extends z.ZodTypeAny>(request: Request, schema: T): z.infer<T> {
  return schema.parse(request.query);
}

export function parseBody<T extends z.ZodTypeAny>(request: Request, schema: T): z.infer<T> {
  return schema.parse(request.body);
}
