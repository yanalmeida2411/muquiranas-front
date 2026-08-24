import { z } from "zod";

/**
 * Formulario de recompensa.
 *
 * `hasStockLimit` e um campo so da tela: o backend representa "ilimitada" com
 * `stock: null`, mas um switch e mais claro para o operador do que um campo
 * numerico que precisa ficar vazio.
 */
export const rewardSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Nome deve ter ao menos 2 caracteres")
      .max(150, "Máximo de 150 caracteres"),
    description: z.string().trim().max(1000, "Máximo de 1000 caracteres"),
    type: z.enum(["PRODUCT", "DISCOUNT", "CUSTOM"]),
    pointsCost: z
      .number({ invalid_type_error: "Informe o custo em pontos" })
      .int("Pontos são números inteiros")
      .gt(0, "O custo deve ser maior que zero")
      .max(1_000_000, "Valor acima do limite"),
    productId: z.string().uuid("Selecione um produto").nullable(),
    discountValue: z.number().min(0, "O desconto não pode ser negativo"),
    hasStockLimit: z.boolean(),
    stock: z.number().int("Quantidade inteira").min(0, "Não pode ser negativa"),
    isActive: z.boolean(),
  })
  .superRefine((values, ctx) => {
    // Cada tipo exige o proprio alvo — a mesma regra que o backend aplica.
    if (values.type === "PRODUCT" && !values.productId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["productId"],
        message: "Escolha qual produto o cliente leva",
      });
    }
    if (values.type === "DISCOUNT" && values.discountValue <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["discountValue"],
        message: "Informe o valor do desconto",
      });
    }
  });

export type RewardFormValues = z.infer<typeof rewardSchema>;
