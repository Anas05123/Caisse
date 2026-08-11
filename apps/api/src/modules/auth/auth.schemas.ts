import { z } from "zod";

export const loginSchema = z.object({
  identifier: z.string().trim().min(1).max(120).optional(),
  email: z.string().trim().email().optional(),
  password: z.string().min(1),
}).refine((input) => input.identifier || input.email, {
  message: "Identifiant requis",
  path: ["identifier"],
});
