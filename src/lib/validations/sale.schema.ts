import { z } from "zod";

/**
 * Validacao do carrinho antes de chamar POST /sales.
 * Precos ficam de fora de proposito: quem calcula o total e o backend.
 */
export const saleSchema = z.object({
  customerId: z.string().uuid().nullable().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        quantity: z.number().positive("Quantidade deve ser maior que zero"),
        discount: z.number().min(0).optional(),
        discountType: z.enum(["FIXED", "PERCENT"]).optional(),
      }),
    )
    .min(1, "Adicione ao menos um produto"),
  discount: z.number().min(0).optional(),
  discountType: z.enum(["FIXED", "PERCENT"]).optional(),
  paymentMethod: z.enum(["CASH", "CREDIT_CARD", "DEBIT_CARD", "PIX", "TRANSFER", "OTHER"], {
    required_error: "Selecione a forma de pagamento",
  }),
  notes: z.string().max(300).nullable().optional(),
});

export type SaleFormValues = z.infer<typeof saleSchema>;
