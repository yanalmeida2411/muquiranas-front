import { z } from "zod";
// A lista de unidades vive em um lugar so: duplicar aqui ja fez o formulario
// recusar DOSE e GARRAFA depois que elas entraram no contrato.
import { PRODUCT_UNITS } from "@/lib/utils/labels";

export const productSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Nome deve ter ao menos 2 caracteres")
      .max(120, "Nome muito longo"),
    sku: z.string().trim().min(1, "SKU é obrigatório").max(40, "SKU muito longo"),
    barcode: z.string().trim().max(60, "Código de barras muito longo").optional().or(z.literal("")),
    description: z.string().trim().max(500, "Descrição muito longa").optional().or(z.literal("")),
    categoryId: z.string().uuid("Selecione uma categoria válida").nullable().optional(),
    costPrice: z
      .number({ invalid_type_error: "Informe o preço de custo" })
      .min(0, "Não pode ser negativo"),
    salePrice: z
      .number({ invalid_type_error: "Informe o preço de venda" })
      .positive("Preço de venda deve ser maior que zero"),
    stockQuantity: z.number().min(0, "Não pode ser negativo"),
    minStock: z.number().min(0, "Não pode ser negativo"),
    unit: z.enum(PRODUCT_UNITS),
    tracksExpiry: z.boolean(),
    expiryDate: z.string().optional().or(z.literal("")).nullable(),
    supplierName: z.string().trim().max(120).optional().or(z.literal("")),
    isActive: z.boolean().optional(),
  })
  // A validade so e exigida quando o produto declara que a controla.
  .refine((data) => !data.tracksExpiry || Boolean(data.expiryDate), {
    message: "Informe a data de validade",
    path: ["expiryDate"],
  })
  // Vender abaixo do custo costuma ser erro de digitacao — avisa, e o operador decide.
  .refine((data) => data.costPrice === 0 || data.salePrice >= data.costPrice, {
    message: "Preço de venda está abaixo do custo",
    path: ["salePrice"],
  });

export type ProductFormValues = z.infer<typeof productSchema>;
