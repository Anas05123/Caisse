import { z } from "zod";

const codeField = z.string().trim().min(2).max(32).transform((value) => value.toUpperCase());
const optionalText = z.string().trim().max(400).optional().nullable();

export const listQuerySchema = z.object({
  search: z.string().trim().optional(),
});

export const roleInputSchema = z.object({
  code: codeField,
  name: z.string().trim().min(2).max(80),
  description: optionalText,
});

export const userCreateSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  password: z.string().min(1).max(120),
  roleId: z.string().trim().min(1),
  isActive: z.boolean().default(true),
});

export const userUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  password: z.string().min(1).max(120).optional(),
  roleId: z.string().trim().min(1),
  isActive: z.boolean().default(true),
});

export const categoryInputSchema = z.object({
  code: codeField,
  name: z.string().trim().min(2).max(120),
  description: optionalText,
  isActive: z.boolean().default(true),
});

export const warehouseInputSchema = z.object({
  code: codeField,
  name: z.string().trim().min(2).max(120),
  location: optionalText,
  notes: optionalText,
  isActive: z.boolean().default(true),
});
