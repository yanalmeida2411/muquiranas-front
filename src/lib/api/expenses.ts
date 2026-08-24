import { api, toQuery } from "./client";
import type { PaginatedResponse } from "@/types/api";
import type { Expense, ExpenseListParams, ExpensePayload } from "@/types/expense";

export const expensesApi = {
  list: (params?: ExpenseListParams): Promise<PaginatedResponse<Expense>> =>
    api.getPaginated<Expense>("/expenses", toQuery(params)),

  get: (id: string) => api.get<Expense>(`/expenses/${id}`),

  create: (payload: ExpensePayload) => api.post<Expense>("/expenses", payload),

  update: (id: string, payload: Partial<ExpensePayload>) =>
    api.patch<Expense>(`/expenses/${id}`, payload),

  remove: (id: string) => api.delete(`/expenses/${id}`),
};
