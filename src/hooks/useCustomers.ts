"use client";

import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { customersApi } from "@/lib/api/customers";
import { queryKeys } from "@/lib/queryKeys";
import { useMutationFeedback } from "./useToastMutation";
import type { CustomerListParams, CustomerPayload } from "@/types/customer";
import type { PaginationParams } from "@/types/api";

export function useCustomers(params: CustomerListParams) {
  return useQuery({
    queryKey: queryKeys.customers.list(params),
    queryFn: () => customersApi.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useCustomer(id: string | null) {
  return useQuery({
    queryKey: queryKeys.customers.detail(id ?? ""),
    queryFn: () => customersApi.get(id as string),
    enabled: Boolean(id),
  });
}

export function useCustomerStats(id: string | null) {
  return useQuery({
    queryKey: queryKeys.customers.stats(id ?? ""),
    queryFn: () => customersApi.stats(id as string),
    enabled: Boolean(id),
  });
}

export function useCustomerHistory(id: string | null, params: PaginationParams) {
  return useQuery({
    queryKey: queryKeys.customers.history(id ?? "", params),
    queryFn: () => customersApi.history(id as string, params),
    enabled: Boolean(id),
    placeholderData: keepPreviousData,
  });
}

export function useCreateCustomer() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: (payload: CustomerPayload) => customersApi.create(payload),
    onSuccess: (customer) => {
      toast.success(`Cliente "${customer.name}" cadastrado.`);
      invalidate([queryKeys.customers.all]);
    },
    onError: showError,
  });
}

export function useUpdateCustomer() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<CustomerPayload> }) =>
      customersApi.update(id, payload),
    onSuccess: (customer) => {
      toast.success("Cliente atualizado.");
      invalidate([queryKeys.customers.all, queryKeys.customers.detail(customer.id)]);
    },
    onError: showError,
  });
}
