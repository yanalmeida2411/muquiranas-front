"use client";

import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { tabsApi } from "@/lib/api/tabs";
import { queryKeys, invalidationGroups } from "@/lib/queryKeys";
import { useMutationFeedback } from "./useToastMutation";
import { formatSaleNumber } from "@/lib/utils/masks";
import type {
  AddTabItemPayload,
  CloseTabPayload,
  OpenTabPayload,
  SplitPayload,
  TabListParams,
  TransferTabItemPayload,
  UpdateTabItemPayload,
  UpdateTabPayload,
} from "@/types/tab";

export function useTabs(params: TabListParams) {
  return useQuery({
    queryKey: queryKeys.tabs.list(params),
    queryFn: () => tabsApi.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useTab(id: string | null) {
  return useQuery({
    queryKey: queryKeys.tabs.detail(id ?? ""),
    queryFn: () => tabsApi.get(id as string),
    enabled: Boolean(id),
  });
}

/**
 * Resumo das comandas abertas.
 * Atualiza sozinho porque o badge da sidebar fica visivel a noite inteira.
 */
export function useTabSummary(enabled = true) {
  return useQuery({
    queryKey: queryKeys.tabs.summary,
    queryFn: () => tabsApi.summary(),
    enabled,
    refetchInterval: 60_000,
    staleTime: 30_000,
  });
}

export function useOpenTab() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: (payload: OpenTabPayload) => tabsApi.open(payload),
    onSuccess: (tab) => {
      toast.success(`Comanda "${tab.label}" aberta.`);
      invalidate([queryKeys.tabs.all]);
    },
    onError: showError,
  });
}

export function useUpdateTab() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateTabPayload }) =>
      tabsApi.update(id, payload),
    onSuccess: (tab) => {
      toast.success("Comanda atualizada.");
      invalidate([queryKeys.tabs.all, queryKeys.tabs.detail(tab.id)]);
    },
    onError: showError,
  });
}

/** Lanca item na comanda. O estoque baixa aqui, nao no fechamento. */
export function useAddTabItem() {
  const { queryClient, invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: AddTabItemPayload }) =>
      tabsApi.addItem(id, payload),
    onSuccess: (tab) => {
      // A resposta ja e a comanda inteira: escreve direto no cache e evita um refetch.
      queryClient.setQueryData(queryKeys.tabs.detail(tab.id), tab);
      invalidate(invalidationGroups.afterTabChange);
    },
    onError: showError,
  });
}

export function useUpdateTabItem() {
  const { queryClient, invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: ({
      id,
      itemId,
      payload,
    }: {
      id: string;
      itemId: string;
      payload: UpdateTabItemPayload;
    }) => tabsApi.updateItem(id, itemId, payload),
    onSuccess: (tab) => {
      queryClient.setQueryData(queryKeys.tabs.detail(tab.id), tab);
      invalidate(invalidationGroups.afterTabChange);
    },
    onError: showError,
  });
}

export function useRemoveTabItem() {
  const { queryClient, invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: ({ id, itemId }: { id: string; itemId: string }) => tabsApi.removeItem(id, itemId),
    onSuccess: (tab) => {
      toast.success("Item removido. Estoque devolvido.");
      queryClient.setQueryData(queryKeys.tabs.detail(tab.id), tab);
      invalidate(invalidationGroups.afterTabChange);
    },
    onError: showError,
  });
}

export function useCloseTab() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: CloseTabPayload }) =>
      tabsApi.close(id, payload),
    onSuccess: ({ tab, sale }) => {
      toast.success(
        `Comanda "${tab.label}" fechada. Venda ${formatSaleNumber(sale.saleNumber)} registrada.`,
      );
      invalidate([...invalidationGroups.afterTabChange, ...invalidationGroups.afterSale]);
    },
    onError: showError,
  });
}

export function useCancelTab() {
  const { invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => tabsApi.cancel(id, reason),
    onSuccess: (tab) => {
      toast.success(`Comanda "${tab.label}" cancelada. Estoque devolvido.`);
      invalidate(invalidationGroups.afterTabChange);
    },
    onError: showError,
  });
}

/**
 * Transfere um item para outra comanda.
 *
 * O estoque nao se mexe — o produto ja saiu no lancamento; a operacao so troca
 * o item de conta. As duas comandas sao invalidadas: a de origem volta na
 * resposta, a de destino precisa ser relida.
 */
export function useTransferTabItem() {
  const { queryClient, invalidate, showError } = useMutationFeedback();

  return useMutation({
    mutationFn: ({
      id,
      itemId,
      payload,
    }: {
      id: string;
      itemId: string;
      payload: TransferTabItemPayload;
    }) => tabsApi.transferItem(id, itemId, payload),
    onSuccess: (tab, variables) => {
      toast.success("Item transferido.");
      queryClient.setQueryData(queryKeys.tabs.detail(tab.id), tab);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.tabs.detail(variables.payload.targetTabId),
      });
      invalidate([queryKeys.tabs.all]);
    },
    onError: showError,
  });
}

/**
 * Calcula a divisao da conta.
 *
 * E uma mutation por ser POST, mas nao muda nada no servidor: o resultado
 * existe so para a tela mostrar quanto cada pessoa deve. Fechar a comanda
 * continua sendo uma operacao separada.
 */
export function useSplitTab() {
  const { showError } = useMutationFeedback();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: SplitPayload }) =>
      tabsApi.split(id, payload),
    onError: showError,
  });
}
