import { api, toQuery } from "./client";
import type { PaginatedResponse, PaginationParams } from "@/types/api";
import type {
  Supplier,
  SupplierListParams,
  SupplierPayload,
  SupplierPurchase,
  SupplierStats,
} from "@/types/supplier";

/**
 * Cadastro de fornecedores.
 *
 * Especificado pelo front em `CONTRACT-DELTA-FORNECEDORES.md`. Enquanto o
 * backend nao publica estas rotas elas respondem 404, e a tela mostra o estado
 * "modulo pendente" — mesmo caminho que /tabs seguiu. O historico de compras
 * NAO depende delas: ele sai das entradas de estoque, que ja existem.
 */
export const suppliersApi = {
  list: (params?: SupplierListParams): Promise<PaginatedResponse<Supplier>> =>
    api.getPaginated<Supplier>("/suppliers", toQuery(params)),

  get: (id: string) => api.get<Supplier>(`/suppliers/${id}`),

  create: (payload: SupplierPayload) => api.post<Supplier>("/suppliers", payload),

  update: (id: string, payload: Partial<SupplierPayload>) =>
    api.patch<Supplier>(`/suppliers/${id}`, payload),

  /** Agregados de compra calculados pelo backend a partir das entradas. */
  stats: (id: string) => api.get<SupplierStats>(`/suppliers/${id}/stats`),

  purchases: (
    id: string,
    params?: PaginationParams,
  ): Promise<PaginatedResponse<SupplierPurchase>> =>
    api.getPaginated<SupplierPurchase>(`/suppliers/${id}/purchases`, toQuery(params)),
};
