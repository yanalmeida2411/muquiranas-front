"use client";

import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { expensesApi } from "@/lib/api/expenses";
import { queryKeys } from "@/lib/queryKeys";
import { useMutationFeedback } from "./useToastMutation";
import type { ExpenseListParams, ExpensePayload } from "@/types/expense";

export function useExpenses(params: ExpenseListParams) {
  return useQuery({
    queryKey: queryKeys.expenses.list(params),
    queryFn: () => expensesApi.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useCreateExpense() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: (payload: ExpensePayload) => expensesApi.create(payload),
    onSuccess: () => {
      toast.success("Despesa registrada.");
      invalidate([queryKeys.expenses.all, queryKeys.dashboard.all]);
    },
    onError: showError,
  });
}

export function useUpdateExpense() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<ExpensePayload> }) =>
      expensesApi.update(id, payload),
    onSuccess: () => {
      toast.success("Despesa atualizada.");
      invalidate([queryKeys.expenses.all, queryKeys.dashboard.all]);
    },
    onError: showError,
  });
}

export function useDeleteExpense() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: (id: string) => expensesApi.remove(id),
    onSuccess: () => {
      toast.success("Despesa excluída.");
      invalidate([queryKeys.expenses.all, queryKeys.dashboard.all]);
    },
    onError: showError,
  });
}
