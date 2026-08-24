import { api, toQuery } from "./client";
import type { PaginatedResponse, PaginationParams } from "@/types/api";
import type {
  AdjustStockPayload,
  AdjustStockResult,
  InventoryListParams,
  MovementListParams,
  StockMovement,
} from "@/types/inventory";
import type { Product } from "@/types/product";

/** As listagens de estoque devolvem Product — nao existe entidade separada de inventario. */
export const inventoryApi = {
  list: (params?: InventoryListParams): Promise<PaginatedResponse<Product>> =>
    api.getPaginated<Product>("/inventory", toQuery(params)),

  lowStock: (params?: PaginationParams): Promise<PaginatedResponse<Product>> =>
    api.getPaginated<Product>("/inventory/low-stock", toQuery(params)),

  outOfStock: (params?: PaginationParams): Promise<PaginatedResponse<Product>> =>
    api.getPaginated<Product>("/inventory/out-of-stock", toQuery(params)),

  expired: (params?: PaginationParams): Promise<PaginatedResponse<Product>> =>
    api.getPaginated<Product>("/inventory/expired", toQuery(params)),

  expiring: (days = 30, params?: PaginationParams): Promise<PaginatedResponse<Product>> =>
    api.getPaginated<Product>("/inventory/expiring", { days, ...toQuery(params) }),

  adjust: (payload: AdjustStockPayload) =>
    api.post<AdjustStockResult>("/inventory/adjust", payload),

  movements: (params?: MovementListParams): Promise<PaginatedResponse<StockMovement>> =>
    api.getPaginated<StockMovement>("/inventory/movements", toQuery(params)),
};
