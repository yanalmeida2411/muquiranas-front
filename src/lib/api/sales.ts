import { api, toQuery } from "./client";
import type { PaginatedResponse } from "@/types/api";
import type { CreateSalePayload, Sale, SaleListParams } from "@/types/sale";

export const salesApi = {
  list: (params?: SaleListParams): Promise<PaginatedResponse<Sale>> =>
    api.getPaginated<Sale>("/sales", toQuery(params)),

  get: (id: string) => api.get<Sale>(`/sales/${id}`),

  /** O payload nao carrega precos — o backend e a autoridade dos totais. */
  create: (payload: CreateSalePayload) => api.post<Sale>("/sales", payload),

  cancel: (id: string, reason: string) => api.post<Sale>(`/sales/${id}/cancel`, { reason }),
};
