import { api, toQuery } from "./client";
import type { PaginatedResponse } from "@/types/api";
import type {
  Goal,
  GoalListParams,
  GoalOutcomePayload,
  GoalProgress,
  UpdateGoalPayload,
  UpsertGoalPayload,
} from "@/types/goal";

export const goalsApi = {
  list: (params?: GoalListParams): Promise<PaginatedResponse<Goal>> =>
    api.getPaginated<Goal>("/goals", toQuery(params)),

  /**
   * Progresso das metas que cobrem HOJE — o que o dashboard mostra.
   * Uma entrada por combinacao periodo+metrica com meta cadastrada.
   */
  current: () => api.get<GoalProgress[]>("/goals/current"),

  /**
   * Cria ou substitui a meta da janela.
   *
   * Para os periodos fixos (diaria/semanal/mensal) o upsert continua sendo o
   * caminho certo: redefinir agosto e sempre a mesma meta, e duas metas
   * concorrentes para o mesmo mes seriam um problema, nao um recurso.
   */
  upsert: (payload: UpsertGoalPayload) => api.post<Goal>("/goals", payload),

  /**
   * Edita uma meta existente pelo id.
   *
   * Necessario desde que existe janela livre (`CUSTOM`): duas campanhas podem
   * coexistir no mesmo mes, entao "a meta de setembro" deixou de ser um
   * endereco unico e o upsert nao consegue mais dizer qual delas mudar.
   * Ver CONTRACT-DELTA-METAS.md.
   */
  update: (id: string, payload: UpdateGoalPayload) => api.patch<Goal>(`/goals/${id}`, payload),

  /** Encerra a meta no braco: ATINGIDA ou NAO ATINGIDA, com o motivo. */
  setOutcome: (id: string, payload: GoalOutcomePayload) =>
    api.post<Goal>(`/goals/${id}/outcome`, payload),

  /** Reabre uma meta encerrada manualmente — volta a valer o calculo automatico. */
  clearOutcome: (id: string) => api.delete<Goal>(`/goals/${id}/outcome`),

  remove: (id: string) => api.delete<{ message: string }>(`/goals/${id}`),
};
