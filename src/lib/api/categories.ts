import { api, toQuery } from "./client";
import type { PaginatedResponse } from "@/types/api";
import type { Category, CategoryListParams, CategoryPayload } from "@/types/category";

export const categoriesApi = {
  list: (params?: CategoryListParams): Promise<PaginatedResponse<Category>> =>
    api.getPaginated<Category>("/categories", toQuery(params)),

  get: (id: string) => api.get<Category>(`/categories/${id}`),

  create: (payload: CategoryPayload) => api.post<Category>("/categories", payload),

  update: (id: string, payload: Partial<CategoryPayload>) =>
    api.patch<Category>(`/categories/${id}`, payload),

  toggleStatus: (id: string) => api.patch<Category>(`/categories/${id}/toggle-status`),

  remove: (id: string) => api.delete(`/categories/${id}`),
};
