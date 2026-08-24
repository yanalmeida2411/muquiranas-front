import { api, toQuery } from "./client";
import type { PaginatedResponse } from "@/types/api";
import type { Product, ProductListParams, ProductPayload } from "@/types/product";

export const productsApi = {
  list: (params?: ProductListParams): Promise<PaginatedResponse<Product>> =>
    api.getPaginated<Product>("/products", toQuery(params)),

  /** Busca quente do PDV — array cru, sem paginacao. */
  search: (q: string, limit = 20, signal?: AbortSignal): Promise<Product[]> =>
    api.get<Product[]>("/products/search", { q, limit }, signal),

  get: (id: string) => api.get<Product>(`/products/${id}`),

  create: (payload: ProductPayload) => api.post<Product>("/products", payload),

  update: (id: string, payload: Partial<ProductPayload>) =>
    api.patch<Product>(`/products/${id}`, payload),

  toggleStatus: (id: string) => api.patch<Product>(`/products/${id}/toggle-status`),

  remove: (id: string) => api.delete(`/products/${id}`),
};
