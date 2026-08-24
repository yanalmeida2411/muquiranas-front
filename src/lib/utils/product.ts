import { differenceInCalendarDays } from "date-fns";
import { fromApiDate, nowInStoreTz } from "./date";
import type { StockStatus } from "@/types/common";
import type { Product } from "@/types/product";

/**
 * Estado de estoque em tres niveis.
 * A API expoe so `isLowStock`; o front separa "zerado" de "baixo" porque
 * as duas situacoes exigem acoes diferentes do operador.
 */
export function stockStatusOf(product: Pick<Product, "stockQuantity" | "isLowStock">): StockStatus {
  if (product.stockQuantity <= 0) return "OUT";
  if (product.isLowStock) return "LOW";
  return "OK";
}

/**
 * Dias ate a validade. Negativo quando ja venceu, null quando o produto
 * nao controla validade. Derivado no front — a API so manda `isExpired`.
 */
export function daysToExpiry(product: Pick<Product, "tracksExpiry" | "expiryDate">): number | null {
  if (!product.tracksExpiry || !product.expiryDate) return null;
  const expiry = fromApiDate(product.expiryDate);
  if (!expiry) return null;
  return differenceInCalendarDays(expiry, nowInStoreTz());
}

/** Valor imobilizado no estoque deste produto. */
export function stockValueOf(product: Pick<Product, "stockQuantity" | "costPrice">): number {
  return product.stockQuantity * product.costPrice;
}
