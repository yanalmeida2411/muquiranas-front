import type { DateRangeParams, PaginationParams } from "./api";
import type { Product } from "./product";

export type StockMovementType =
  "ENTRY" | "SALE" | "ADJUSTMENT_IN" | "ADJUSTMENT_OUT" | "RETURN" | "LOSS" | "EXPIRED";

/** Tipos que o operador pode lancar manualmente em POST /inventory/adjust. */
export type ManualMovementType = Exclude<StockMovementType, "SALE" | "RETURN">;

export interface StockMovement {
  id: string;
  productId: string;
  product: { id: string; name: string; sku: string } | null;
  /** Sempre positivo — o sinal vem do `type`. */
  quantity: number;
  type: StockMovementType;
  stockBefore: number;
  stockAfter: number;
  reason: string;
  userId: string;
  userName: string;
  saleId: string | null;
  notes: string;
  createdAt: string;
}

export interface AdjustStockPayload {
  productId: string;
  type: ManualMovementType;
  /** Sempre positivo. */
  quantity: number;
  reason: string;
  notes?: string;
}

/** POST /inventory/adjust devolve o produto atualizado e o movimento gerado. */
export interface AdjustStockResult {
  product: Product;
  movement: StockMovement;
}

export interface InventoryListParams extends PaginationParams {
  search?: string;
  categoryId?: string;
}

export interface MovementListParams extends PaginationParams, DateRangeParams {
  productId?: string;
  type?: StockMovementType;
}
