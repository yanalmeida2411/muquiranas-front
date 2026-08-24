"use client";

import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { categoriesApi } from "@/lib/api/categories";
import { queryKeys } from "@/lib/queryKeys";
import { useMutationFeedback } from "./useToastMutation";
import type { CategoryListParams, CategoryPayload } from "@/types/category";

export function useCategories(params: CategoryListParams = {}) {
  return useQuery({
    queryKey: queryKeys.categories.list(params),
    queryFn: () => categoriesApi.list(params),
    // Categorias mudam pouco e alimentam quase todos os selects.
    staleTime: 5 * 60_000,
    placeholderData: keepPreviousData,
  });
}

/** Lista enxuta para popular selects — pega tudo de uma vez. */
export function useCategoryOptions() {
  return useQuery({
    queryKey: queryKeys.categories.list({ options: true }),
    queryFn: () => categoriesApi.list({ limit: 100, status: "active" }),
    staleTime: 5 * 60_000,
    select: (result) => result.data,
  });
}

export function useCreateCategory() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: (payload: CategoryPayload) => categoriesApi.create(payload),
    onSuccess: (category) => {
      toast.success(`Categoria "${category.name}" criada.`);
      invalidate([queryKeys.categories.all, queryKeys.products.all]);
    },
    onError: showError,
  });
}

export function useUpdateCategory() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<CategoryPayload> }) =>
      categoriesApi.update(id, payload),
    onSuccess: () => {
      toast.success("Categoria atualizada.");
      invalidate([queryKeys.categories.all, queryKeys.products.all]);
    },
    onError: showError,
  });
}

export function useToggleCategoryStatus() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: (id: string) => categoriesApi.toggleStatus(id),
    onSuccess: (category) => {
      toast.success(category.isActive ? "Categoria ativada." : "Categoria desativada.");
      invalidate([queryKeys.categories.all, queryKeys.products.all]);
    },
    onError: showError,
  });
}
