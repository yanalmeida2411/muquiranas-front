import { api, toQuery } from "./client";
import type { PaginatedResponse } from "@/types/api";
import type {
  CashMovement,
  CashMovementListParams,
  CashMovementPayload,
  CashRegister,
  CashRegisterListParams,
  CashSummary,
  CloseCashRegisterPayload,
  OpenCashRegisterPayload,
} from "@/types/cash";

export const cashApi = {
  list: (params?: CashRegisterListParams): Promise<PaginatedResponse<CashRegister>> =>
    api.getPaginated<CashRegister>("/cash-registers", toQuery(params)),

  /**
   * Turno aberto do operador logado.
   * Responde 404 quando nao ha caixa aberto — o hook trata isso como `null`,
   * porque "sem caixa aberto" e um estado normal do sistema, nao um erro.
   */
  current: () => api.get<CashRegister>("/cash-registers/current"),

  /** Resumo para o dashboard: se ha caixa aberto e quanto tem na gaveta. */
  summary: () => api.get<CashSummary>("/cash-registers/summary"),

  get: (id: string) => api.get<CashRegister>(`/cash-registers/${id}`),

  movements: (
    id: string,
    params?: CashMovementListParams,
  ): Promise<PaginatedResponse<CashMovement>> =>
    api.getPaginated<CashMovement>(`/cash-registers/${id}/movements`, toQuery(params)),

  open: (payload: OpenCashRegisterPayload) => api.post<CashRegister>("/cash-registers", payload),

  /** Sangria, suprimento e ajuste — discriminados pelo `type` do payload. */
  addMovement: (id: string, payload: CashMovementPayload) =>
    api.post<CashRegister>(`/cash-registers/${id}/movements`, payload),

  close: (id: string, payload: CloseCashRegisterPayload) =>
    api.post<CashRegister>(`/cash-registers/${id}/close`, payload),
};
