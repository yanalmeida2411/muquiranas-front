"use client";

import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { inventoryApi } from "@/lib/api/inventory";
import { queryKeys, invalidationGroups } from "@/lib/queryKeys";
import { useMutationFeedback } from "./useToastMutation";
import type { PaginationParams } from "@/types/api";
import type {
  AdjustStockPayload,
  InventoryListParams,
  MovementListParams,
} from "@/types/inventory";

export function useInventory(params: InventoryListParams) {
  return useQuery({
    queryKey: queryKeys.inventory.list(params),
    queryFn: () => inventoryApi.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useStockMovements(params: MovementListParams) {
  return useQuery({
    queryKey: queryKeys.inventory.movements(params),
    queryFn: () => inventoryApi.movements(params),
    placeholderData: keepPreviousData,
  });
}

export function useLowStock(params: PaginationParams = {}, enabled = true) {
  return useQuery({
    queryKey: [...queryKeys.inventory.lowStock, params],
    queryFn: () => inventoryApi.lowStock(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useOutOfStock(params: PaginationParams = {}, enabled = true) {
  return useQuery({
    queryKey: [...queryKeys.inventory.outOfStock, params],
    queryFn: () => inventoryApi.outOfStock(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useExpiredProducts(params: PaginationParams = {}, enabled = true) {
  return useQuery({
    queryKey: [...queryKeys.inventory.expired, params],
    queryFn: () => inventoryApi.expired(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useExpiringProducts(days = 30, params: PaginationParams = {}, enabled = true) {
  return useQuery({
    queryKey: [...queryKeys.inventory.expiring(days), params],
    queryFn: () => inventoryApi.expiring(days, params),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export function useAdjustStock() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: (payload: AdjustStockPayload) => inventoryApi.adjust(payload),
    onSuccess: ({ product }) => {
      toast.success(`Estoque de "${product.name}" ajustado para ${product.stockQuantity}.`);
      invalidate(invalidationGroups.afterStockChange);
    },
    onError: showError,
  });
}
