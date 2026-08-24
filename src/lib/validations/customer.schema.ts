import { z } from "zod";
import { onlyDigits } from "@/lib/utils/masks";

export const customerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nome deve ter ao menos 2 caracteres")
    .max(120, "Nome muito longo"),
  phone: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine((value) => !value || onlyDigits(value).length >= 10, {
      message: "Telefone incompleto",
    }),
  email: z.string().trim().email("E-mail inválido").optional().or(z.literal("")),
  address: z.string().trim().max(200).optional().or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
  isActive: z.boolean().optional(),
});

export type CustomerFormValues = z.infer<typeof customerSchema>;
