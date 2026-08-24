import type { Product } from "@/types/product";

export type UnavailableReason = "inactive" | "expired" | "out-of-stock" | null;

/**
 * Regra unica de "posso vender este produto?".
 * O backend valida de novo na hora da venda — aqui e so para nao deixar
 * o operador montar um carrinho que vai ser recusado.
 */
export function unavailableReason(product: Product): UnavailableReason {
  if (!product.isActive) return "inactive";
  if (product.isExpired) return "expired";
  if (product.stockQuantity <= 0) return "out-of-stock";
  return null;
}

export const UNAVAILABLE_LABELS: Record<NonNullable<UnavailableReason>, string> = {
  inactive: "Inativo",
  expired: "Vencido",
  "out-of-stock": "Sem estoque",
};

export const UNAVAILABLE_MESSAGES: Record<NonNullable<UnavailableReason>, string> = {
  inactive: "Produto inativo não pode ser vendido.",
  expired: "Produto vencido não pode ser vendido.",
  "out-of-stock": "Produto sem estoque disponível.",
};
