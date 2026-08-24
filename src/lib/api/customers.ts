import { api, toQuery } from "./client";
import type { PaginatedResponse, PaginationParams } from "@/types/api";
import type {
  Customer,
  CustomerListParams,
  CustomerPayload,
  CustomerStats,
} from "@/types/customer";
import type { Sale } from "@/types/sale";

export const customersApi = {
  list: (params?: CustomerListParams): Promise<PaginatedResponse<Customer>> =>
    api.getPaginated<Customer>("/customers", toQuery(params)),

  get: (id: string) => api.get<Customer>(`/customers/${id}`),

  create: (payload: CustomerPayload) => api.post<Customer>("/customers", payload),

  update: (id: string, payload: Partial<CustomerPayload>) =>
    api.patch<Customer>(`/customers/${id}`, payload),

  history: (id: string, params?: PaginationParams): Promise<PaginatedResponse<Sale>> =>
    api.getPaginated<Sale>(`/customers/${id}/history`, toQuery(params)),

  stats: (id: string) => api.get<CustomerStats>(`/customers/${id}/stats`),
};
