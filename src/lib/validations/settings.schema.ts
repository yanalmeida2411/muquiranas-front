import { z } from "zod";

export const settingsSchema = z.object({
  storeName: z
    .string()
    .trim()
    .min(2, "Informe o nome do estabelecimento")
    .max(80, "Nome muito longo"),
  expiryAlertDays: z
    .number({ invalid_type_error: "Informe os dias de alerta" })
    .int("Use um número inteiro de dias")
    .min(1, "Mínimo de 1 dia")
    .max(365, "Máximo de 365 dias"),
  defaultServiceFeePercent: z
    .number({ invalid_type_error: "Informe a taxa de serviço" })
    .min(0, "Não pode ser negativa")
    .max(100, "Não pode passar de 100%"),
  lowStockAlertEnabled: z.boolean(),
});

export type SettingsFormValues = z.infer<typeof settingsSchema>;
