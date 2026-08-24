"use client";

import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { productsApi } from "@/lib/api/products";
import { queryKeys, invalidationGroups } from "@/lib/queryKeys";
import { useMutationFeedback } from "./useToastMutation";
import type { ProductListParams, ProductPayload } from "@/types/product";

export function useProducts(params: ProductListParams) {
  return useQuery({
    queryKey: queryKeys.products.list(params),
    queryFn: () => productsApi.list(params),
    // Mantem a pagina anterior visivel enquanto a proxima carrega — sem piscar a tabela.
    placeholderData: keepPreviousData,
  });
}

export function useProduct(id: string | null) {
  return useQuery({
    queryKey: queryKeys.products.detail(id ?? ""),
    queryFn: () => productsApi.get(id as string),
    enabled: Boolean(id),
  });
}

/** Busca do PDV. Fica fria (staleTime 0) porque o estoque muda a cada venda. */
export function useProductSearch(term: string, enabled = true) {
  const query = term.trim();

  return useQuery({
    queryKey: queryKeys.products.search(query),
    queryFn: ({ signal }) => productsApi.search(query, 20, signal),
    enabled: enabled && query.length >= 2,
    staleTime: 0,
    placeholderData: keepPreviousData,
  });
}

export function useCreateProduct() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: (payload: ProductPayload) => productsApi.create(payload),
    onSuccess: (product) => {
      toast.success(`Produto "${product.name}" cadastrado.`);
      invalidate(invalidationGroups.afterStockChange);
    },
    onError: showError,
  });
}

export function useUpdateProduct() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<ProductPayload> }) =>
      productsApi.update(id, payload),
    onSuccess: (product) => {
      toast.success(`Produto "${product.name}" atualizado.`);
      invalidate([...invalidationGroups.afterStockChange, queryKeys.products.detail(product.id)]);
    },
    onError: showError,
  });
}

export function useToggleProductStatus() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: (id: string) => productsApi.toggleStatus(id),
    onSuccess: (product) => {
      toast.success(
        product.isActive
          ? `"${product.name}" reativado e disponível para venda.`
          : `"${product.name}" desativado.`,
      );
      invalidate(invalidationGroups.afterStockChange);
    },
    onError: showError,
  });
}
