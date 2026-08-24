import { z } from "zod";
import { isValidDocument, onlyDigits } from "@/lib/utils/masks";

/**
 * Cadastro de fornecedor.
 *
 * So o nome e obrigatorio: o bar cadastra a distribuidora no meio do
 * recebimento, com o entregador esperando, e exigir CNPJ e endereco nessa hora
 * significa que ninguem cadastra. Os campos preenchidos, porem, sao validados —
 * um CNPJ digitado errado e pior do que um CNPJ em branco.
 */
export const supplierSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nome deve ter ao menos 2 caracteres")
    .max(120, "Nome muito longo"),
  tradeName: z.string().trim().max(120, "Nome fantasia muito longo").optional().or(z.literal("")),
  document: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine((value) => isValidDocument(value), { message: "CNPJ ou CPF inválido" }),
  phone: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine((value) => !value || onlyDigits(value).length >= 10, {
      message: "Telefone incompleto",
    }),
  whatsapp: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine((value) => !value || onlyDigits(value).length >= 10, {
      message: "WhatsApp incompleto",
    }),
  email: z.string().trim().email("E-mail inválido").optional().or(z.literal("")),
  address: z.string().trim().max(200, "Endereço muito longo").optional().or(z.literal("")),
  notes: z.string().trim().max(500, "Observação muito longa").optional().or(z.literal("")),
  isActive: z.boolean().optional(),
});

export type SupplierFormValues = z.infer<typeof supplierSchema>;
