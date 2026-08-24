import { api, toQuery } from "./client";
import type { PaginatedResponse } from "@/types/api";
import type {
  AddTabItemPayload,
  CloseTabPayload,
  CloseTabResult,
  OpenTabPayload,
  SplitPayload,
  SplitResult,
  Tab,
  TabListParams,
  TabSummary,
  TransferTabItemPayload,
  UpdateTabItemPayload,
  UpdateTabPayload,
} from "@/types/tab";

export const tabsApi = {
  list: (params?: TabListParams): Promise<PaginatedResponse<Tab>> =>
    api.getPaginated<Tab>("/tabs", toQuery(params)),

  get: (id: string) => api.get<Tab>(`/tabs/${id}`),

  /** Resumo das comandas abertas — badge da sidebar e card do dashboard. */
  summary: () => api.get<TabSummary>("/tabs/summary"),

  open: (payload: OpenTabPayload) => api.post<Tab>("/tabs", payload),

  update: (id: string, payload: UpdateTabPayload) => api.patch<Tab>(`/tabs/${id}`, payload),

  /** Devolve a comanda inteira atualizada — o estoque ja e baixado aqui. */
  addItem: (id: string, payload: AddTabItemPayload) => api.post<Tab>(`/tabs/${id}/items`, payload),

  updateItem: (id: string, itemId: string, payload: UpdateTabItemPayload) =>
    api.patch<Tab>(`/tabs/${id}/items/${itemId}`, payload),

  removeItem: (id: string, itemId: string) => api.delete<Tab>(`/tabs/${id}/items/${itemId}`),

  close: (id: string, payload: CloseTabPayload) =>
    api.post<CloseTabResult>(`/tabs/${id}/close`, payload),

  cancel: (id: string, reason: string) => api.post<Tab>(`/tabs/${id}/cancel`, { reason }),

  /** Move um item para outra comanda. Devolve a comanda de ORIGEM atualizada. */
  transferItem: (id: string, itemId: string, payload: TransferTabItemPayload) =>
    api.post<Tab>(`/tabs/${id}/items/${itemId}/transfer`, payload),

  /** So calcula a divisao — nao altera a comanda. */
  split: (id: string, payload: SplitPayload) => api.post<SplitResult>(`/tabs/${id}/split`, payload),
};
