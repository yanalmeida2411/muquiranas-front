import { z } from "zod";

const CATEGORIES = [
  "SUPPLIES",
  "RENT",
  "UTILITIES",
  "SALARY",
  "MAINTENANCE",
  "MARKETING",
  "TAXES",
  "OTHER",
] as const;

export const expenseSchema = z.object({
  description: z
    .string()
    .trim()
    .min(3, "Descreva a despesa em ao menos 3 caracteres")
    .max(160, "Descrição muito longa"),
  category: z.enum(CATEGORIES, { required_error: "Selecione a categoria" }),
  amount: z
    .number({ invalid_type_error: "Informe o valor" })
    .positive("Valor deve ser maior que zero"),
  date: z.string().min(1, "Informe a data"),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});

export type ExpenseFormValues = z.infer<typeof expenseSchema>;
