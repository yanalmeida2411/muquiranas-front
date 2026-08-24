import { z } from "zod";

const MANUAL_TYPES = ["ENTRY", "ADJUSTMENT_IN", "ADJUSTMENT_OUT", "LOSS", "EXPIRED"] as const;

export const adjustStockSchema = z.object({
  type: z.enum(MANUAL_TYPES, { required_error: "Selecione o tipo de movimentação" }),
  quantity: z
    .number({ invalid_type_error: "Informe a quantidade" })
    .positive("Quantidade deve ser maior que zero"),
  reason: z
    .string()
    .trim()
    .min(3, "Informe o motivo (mínimo 3 caracteres)")
    .max(160, "Motivo muito longo"),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});

export type AdjustStockFormValues = z.infer<typeof adjustStockSchema>;
