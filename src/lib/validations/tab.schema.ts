import { z } from "zod";

export const openTabSchema = z.object({
  label: z
    .string()
    .trim()
    .min(1, "Informe a mesa, o nome ou o número da ficha")
    .max(60, "Identificação muito longa"),
  type: z.enum(["TABLE", "NAME", "CARD"]),
  customerId: z.string().uuid().nullable().optional(),
  notes: z.string().trim().max(300).optional().or(z.literal("")),
});

export type OpenTabFormValues = z.infer<typeof openTabSchema>;

export const closeTabSchema = z.object({
  paymentMethod: z.enum(["CASH", "CREDIT_CARD", "DEBIT_CARD", "PIX", "TRANSFER", "OTHER"], {
    required_error: "Selecione a forma de pagamento",
  }),
  discount: z.number().min(0, "Desconto não pode ser negativo"),
  discountType: z.enum(["FIXED", "PERCENT"]),
  serviceFeePercent: z
    .number()
    .min(0, "Taxa não pode ser negativa")
    .max(100, "Taxa não pode passar de 100%"),
  customerId: z.string().uuid().nullable().optional(),
  notes: z.string().trim().max(300).optional().or(z.literal("")),
});

export type CloseTabFormValues = z.infer<typeof closeTabSchema>;
