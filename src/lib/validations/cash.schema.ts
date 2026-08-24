import { z } from "zod";

/**
 * Abertura de caixa.
 * Valor inicial pode ser zero — nem todo turno comeca com troco na gaveta.
 */
export const openCashRegisterSchema = z.object({
  openingAmount: z
    .number({ invalid_type_error: "Informe o valor inicial" })
    .min(0, "O valor inicial não pode ser negativo")
    .max(1_000_000, "Valor acima do limite"),
  notes: z.string().trim().max(500, "Máximo de 500 caracteres").optional(),
});

export type OpenCashRegisterFormValues = z.infer<typeof openCashRegisterSchema>;

/**
 * Sangria e suprimento.
 * O motivo e obrigatorio: sangria sem justificativa e exatamente o buraco que
 * a conferencia do fechamento nao consegue explicar depois.
 */
export const cashMovementSchema = z.object({
  amount: z
    .number({ invalid_type_error: "Informe o valor" })
    .gt(0, "O valor deve ser maior que zero")
    .max(1_000_000, "Valor acima do limite"),
  reason: z
    .string()
    .trim()
    .min(3, "Descreva o motivo (mínimo 3 caracteres)")
    .max(255, "Máximo de 255 caracteres"),
});

export type CashMovementFormValues = z.infer<typeof cashMovementSchema>;

/** Ajuste manual — o unico lancamento que aceita valor negativo. */
export const cashAdjustmentSchema = z.object({
  amount: z
    .number({ invalid_type_error: "Informe o valor" })
    .refine((value) => value !== 0, "O ajuste não pode ser zero")
    .refine((value) => Math.abs(value) <= 1_000_000, "Valor acima do limite"),
  reason: z
    .string()
    .trim()
    .min(3, "Descreva o motivo (mínimo 3 caracteres)")
    .max(255, "Máximo de 255 caracteres"),
});

export type CashAdjustmentFormValues = z.infer<typeof cashAdjustmentSchema>;

/**
 * Fechamento.
 * `countedAmount` e o dinheiro fisico contado. Nao ha valor "sugerido" no
 * formulario de proposito: se a tela preenchesse o esperado, o operador
 * confirmaria sem contar e a conferencia perderia a razao de existir.
 */
export const closeCashRegisterSchema = z.object({
  countedAmount: z
    .number({ invalid_type_error: "Informe o valor contado" })
    .min(0, "O valor contado não pode ser negativo")
    .max(1_000_000, "Valor acima do limite"),
  closingNotes: z.string().trim().max(500, "Máximo de 500 caracteres").optional(),
});

export type CloseCashRegisterFormValues = z.infer<typeof closeCashRegisterSchema>;
