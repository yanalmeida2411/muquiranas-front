"use client";

import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { salesApi } from "@/lib/api/sales";
import { queryKeys, invalidationGroups } from "@/lib/queryKeys";
import { useMutationFeedback } from "./useToastMutation";
import { formatSaleNumber } from "@/lib/utils/masks";
import type { CreateSalePayload, SaleListParams } from "@/types/sale";

export function useSales(params: SaleListParams) {
  return useQuery({
    queryKey: queryKeys.sales.list(params),
    queryFn: () => salesApi.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useSale(id: string | null) {
  return useQuery({
    queryKey: queryKeys.sales.detail(id ?? ""),
    queryFn: () => salesApi.get(id as string),
    enabled: Boolean(id),
  });
}

/**
 * Registra a venda. O toast de sucesso fica a cargo da tela do PDV,
 * que precisa do numero da venda no texto e limpa o carrinho junto.
 */
export function useCreateSale() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: (payload: CreateSalePayload) => salesApi.create(payload),
    onSuccess: () => invalidate(invalidationGroups.afterSale),
    onError: showError,
  });
}

export function useCancelSale() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => salesApi.cancel(id, reason),
    onSuccess: (sale) => {
      toast.success(`Venda ${formatSaleNumber(sale.saleNumber)} cancelada. Estoque devolvido.`);
      invalidate([...invalidationGroups.afterSale, queryKeys.sales.detail(sale.id)]);
    },
    onError: showError,
  });
}
