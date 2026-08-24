import { z } from "zod";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida");
const isoDateOrEmpty = isoDate.or(z.literal(""));

/**
 * Cadastro de meta.
 *
 * Duas formas de definir a janela, e por isso o `superRefine`:
 *
 * - `DAILY`/`WEEKLY`/`MONTHLY` — a janela sai da data de referência; o backend
 *   normaliza para o início do período. É o caminho de sempre.
 * - `CUSTOM` — a janela é digitada, ponta a ponta. É como uma meta de campanha
 *   nasce ("01/09 a 30/09"), e aí as duas datas passam a ser obrigatórias.
 */
export const goalSchema = z
  .object({
    name: z.string().trim().max(120, "Máximo de 120 caracteres"),
    description: z.string().trim().max(500, "Máximo de 500 caracteres"),
    period: z.enum(["DAILY", "WEEKLY", "MONTHLY", "CUSTOM"]),
    metric: z.enum(["REVENUE", "PROFIT", "SALES_COUNT"]),
    targetValue: z
      .number({ invalid_type_error: "Informe o valor da meta" })
      .gt(0, "A meta deve ser maior que zero")
      .max(100_000_000, "Valor acima do limite"),
    /**
     * Qualquer dia dentro da janela — o backend normaliza para o inicio dela.
     * Vazio significa hoje.
     */
    referenceDate: isoDateOrEmpty,
    /** Usados so quando `period` e CUSTOM. */
    startDate: isoDateOrEmpty,
    endDate: isoDateOrEmpty,
    /** Responsavel pela meta. Vazio = sem dono definido. */
    ownerId: z.string(),
  })
  .superRefine((values, ctx) => {
    if (values.period !== "CUSTOM") return;

    if (!values.startDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["startDate"],
        message: "Informe o início do período",
      });
    }
    if (!values.endDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endDate"],
        message: "Informe o fim do período",
      });
    }
    // Datas puras YYYY-MM-DD sao ordenaveis como string — comparar assim evita
    // criar um Date so para isso e o deslocamento de fuso que vem junto.
    if (values.startDate && values.endDate && values.endDate < values.startDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endDate"],
        message: "O fim do período não pode ser antes do início",
      });
    }
  });

export type GoalFormValues = z.infer<typeof goalSchema>;

/**
 * Encerramento manual.
 *
 * A observação é obrigatória quando a meta é marcada como NÃO ATINGIDA: um
 * histórico de metas perdidas sem motivo não serve para comparar desempenho
 * depois — que é justamente para o que o histórico existe.
 */
export const goalOutcomeSchema = z
  .object({
    outcome: z.enum(["ACHIEVED", "MISSED"]),
    notes: z.string().trim().max(500, "Máximo de 500 caracteres"),
  })
  .superRefine((values, ctx) => {
    if (values.outcome === "MISSED" && values.notes.length < 3) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["notes"],
        message: "Explique por que a meta não foi atingida",
      });
    }
  });

export type GoalOutcomeFormValues = z.infer<typeof goalOutcomeSchema>;
